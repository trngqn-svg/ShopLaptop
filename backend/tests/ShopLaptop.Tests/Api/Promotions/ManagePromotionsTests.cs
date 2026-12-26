using System.Net;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Promotions;

// Acceptance criteria PROMO-LIST-*, GET, CREATE, UPDATE and DELETE from docs/api/promotions.md.
public class ManagePromotionsTests(ApiFactory factory) : PromotionTestBase(factory)
{
    // ---------- list ----------

    [Fact]
    public async Task PROMO_LIST_01_newest_first_with_the_contract_fields()
    {
        foreach (var code in new[] { "AAA", "BBB", "CCC" }) await CreatePromotionAsync(code);

        var response = await GetAsync(PromotionsPath, "admin");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var items = JsonNode.Parse(await response.Content.ReadAsStringAsync())!["items"]!.AsArray();
        Assert.Equal(["CCC", "BBB", "AAA"], items.Select(i => (string)i!["code"]!));
        foreach (var item in items) AssertOnlyFields(item, PromotionFields);
    }

    [Fact]
    public async Task PROMO_LIST_02_filters_by_the_first_status_that_applies()
    {
        var past = DateTime.UtcNow.AddDays(-1);
        await CreatePromotionAsync("ACTIVE");
        await CreatePromotionAsync("SCHEDULED", ("startsAt", DateTime.UtcNow.AddDays(1)));
        await CreatePromotionAsync("EXPIRED", ("endsAt", past));
        var usedUp = await CreatePromotionAsync("USEDUP", ("usageLimit", 1));
        await SetUsedCountAsync(usedUp.Id, 1);
        var all = await CreatePromotionAsync("DISABLED", ("isActive", false), ("endsAt", past), ("usageLimit", 1));
        await SetUsedCountAsync(all.Id, 1);

        foreach (var status in new[] { "Active", "Scheduled", "Expired", "UsedUp", "Disabled" })
        {
            var item = Assert.Single((await ListPromotionsAsync($"?status={status}")).Items);
            Assert.Equal(status.ToUpperInvariant(), item.Code);
            Assert.Equal(status, item.Status);
        }
    }

    [Fact]
    public async Task PROMO_LIST_03_searches_part_of_the_code()
    {
        await CreatePromotionAsync("TET2027");
        await CreatePromotionAsync("SALE-10");

        Assert.Equal("TET2027", Assert.Single((await ListPromotionsAsync("?q=tet")).Items).Code);
        Assert.Equal("SALE-10", Assert.Single((await ListPromotionsAsync("?q=e-1")).Items).Code);
        Assert.Empty((await ListPromotionsAsync("?q=%25")).Items);
    }

    [Fact]
    public async Task PROMO_LIST_04_pages()
    {
        foreach (var code in new[] { "AAA", "BBB", "CCC" }) await CreatePromotionAsync(code);

        var page = await ListPromotionsAsync("?page=2&pageSize=2");

        Assert.Equal("AAA", Assert.Single(page.Items).Code);
        Assert.Equal((2, 2, 3), (page.Page, page.PageSize, page.TotalCount));
    }

    [Fact]
    public async Task PROMO_LIST_05_bad_parameters_return_400()
    {
        foreach (var (query, field) in new[]
                 {
                     ("?page=0", "page"), ("?pageSize=101", "pageSize"), ("?status=Lost", "status"), ($"?q={new string('a', 101)}", "q"),
                 })
            await RegisterTests.AssertValidationErrorAsync(await GetAsync(PromotionsPath + query, "admin"), field);
    }

    [Fact]
    public async Task PROMO_LIST_06_only_admins_manage_codes()
    {
        var promotion = await CreatePromotionAsync();
        var one = $"{PromotionsPath}/{promotion.Id}";
        var customer = await TokenAsync("customer");

        foreach (var (token, expected) in new[] { (null, HttpStatusCode.Unauthorized), (customer, HttpStatusCode.Forbidden) })
        {
            Assert.Equal(expected, (await SendAsync(HttpMethod.Get, PromotionsPath, token)).StatusCode);
            Assert.Equal(expected, (await SendAsync(HttpMethod.Get, one, token)).StatusCode);
            Assert.Equal(expected, (await SendAsync(HttpMethod.Post, PromotionsPath, token, PromotionBody("OTHER"))).StatusCode);
            Assert.Equal(expected, (await SendAsync(HttpMethod.Put, one, token, PromotionBody("TET2027", ("value", 50)))).StatusCode);
            Assert.Equal(expected, (await SendAsync(HttpMethod.Delete, one, token)).StatusCode);
        }
        Assert.Equal(promotion, Assert.Single((await ListPromotionsAsync()).Items));
    }

    // ---------- get ----------

    [Fact]
    public async Task PROMO_GET_01_returns_the_code_or_404()
    {
        var created = await CreatePromotionAsync();

        Assert.Equal(created, await GetPromotionAsync(created.Id));
        Assert.Equal(HttpStatusCode.NotFound, (await GetAsync($"{PromotionsPath}/999", "admin")).StatusCode);
    }

    // ---------- create ----------

    [Fact]
    public async Task PROMO_CREATE_01_normalizes_the_code_and_returns_utc_dates()
    {
        var response = await PostPromotionAsync(PromotionBody(" tet2027 ",
            ("maxDiscount", 2000000), ("minSubtotal", 15000000), ("usageLimit", 100),
            ("startsAt", "2027-01-20T00:00:00+07:00"), ("endsAt", "2027-02-10T00:00:00+07:00")));

        var promotion = await ReadAsync<Promotion>(response, HttpStatusCode.Created);
        Assert.Equal(("TET2027", "Percent", 10m, 2000000m, 15000000m),
            (promotion.Code, promotion.Type, promotion.Value, promotion.MaxDiscount, promotion.MinSubtotal));
        Assert.Equal(new DateTime(2027, 1, 19, 17, 0, 0, DateTimeKind.Utc), promotion.StartsAt);
        Assert.Equal(new DateTime(2027, 2, 9, 17, 0, 0, DateTimeKind.Utc), promotion.EndsAt);
        Assert.Equal(DateTimeKind.Utc, promotion.StartsAt!.Value.Kind);
        Assert.Equal((100, 0, true), (promotion.UsageLimit, promotion.UsedCount, promotion.IsActive));
        Assert.InRange(promotion.CreatedAt, DateTime.UtcNow.AddMinutes(-1), DateTime.UtcNow.AddMinutes(1));

        var location = response.Headers.Location!;
        var path = location.IsAbsoluteUri ? location.AbsolutePath : location.OriginalString;
        Assert.Equal($"{PromotionsPath}/{promotion.Id}", path);
        AssertSameJson(await response.Content.ReadAsStringAsync(), await (await GetAsync(path, "admin")).Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task PROMO_CREATE_02_conditions_are_optional()
    {
        var promotion = await CreatePromotionAsync("FLAT", ("type", "Amount"), ("value", 500000));

        Assert.Equal(("Amount", 500000m, "Active"), (promotion.Type, promotion.Value, promotion.Status));
        Assert.Null(promotion.MaxDiscount);
        Assert.Null(promotion.MinSubtotal);
        Assert.Null(promotion.StartsAt);
        Assert.Null(promotion.EndsAt);
        Assert.Null(promotion.UsageLimit);
    }

    [Fact]
    public async Task PROMO_CREATE_03_bad_code_returns_400()
    {
        foreach (var code in new[] { "AB", new string('A', 21), "TET 2027", "TẾT" })
            await RegisterTests.AssertValidationErrorAsync(await PostPromotionAsync(PromotionBody(code)), "code");
        await RegisterTests.AssertValidationErrorAsync(await PostPromotionAsync(Without(PromotionBody(), "code")), "code");
    }

    [Fact]
    public async Task PROMO_CREATE_04_bad_value_or_type_returns_400()
    {
        foreach (var (type, value) in new[]
                 {
                     ("Percent", 0m), ("Percent", 101m), ("Percent", 10.5m), ("Amount", 0m), ("Amount", 1000.5m), ("Amount", 1000000000m),
                 })
            await RegisterTests.AssertValidationErrorAsync(
                await PostPromotionAsync(PromotionBody("BAD", ("type", type), ("value", value))), "value");
        await RegisterTests.AssertValidationErrorAsync(await PostPromotionAsync(Without(PromotionBody(), "value")), "value");
        await RegisterTests.AssertValidationErrorAsync(await PostPromotionAsync(PromotionBody("BAD", ("type", "Free"))), "type");
        await RegisterTests.AssertValidationErrorAsync(await PostPromotionAsync(Without(PromotionBody(), "type")), "type");
    }

    [Fact]
    public async Task PROMO_CREATE_05_bad_conditions_return_400()
    {
        await RegisterTests.AssertValidationErrorAsync(
            await PostPromotionAsync(PromotionBody("BAD", ("type", "Amount"), ("value", 1000), ("maxDiscount", 500))), "maxDiscount");
        foreach (var field in new[] { "maxDiscount", "minSubtotal", "usageLimit" })
            await RegisterTests.AssertValidationErrorAsync(await PostPromotionAsync(PromotionBody("BAD", (field, 0))), field);
        await RegisterTests.AssertValidationErrorAsync(await PostPromotionAsync(Without(PromotionBody(), "isActive")), "isActive");
    }

    [Fact]
    public async Task PROMO_CREATE_06_bad_dates_return_400()
    {
        const string date = "2027-01-20T00:00:00Z";

        await RegisterTests.AssertValidationErrorAsync(
            await PostPromotionAsync(PromotionBody("BAD", ("startsAt", date), ("endsAt", date))), "endsAt");
        foreach (var field in new[] { "startsAt", "endsAt" })
            await RegisterTests.AssertValidationErrorAsync(
                await PostPromotionAsync(PromotionBody("BAD", (field, "2027-01-20T00:00:00"))), field);
    }

    [Fact]
    public async Task PROMO_CREATE_07_code_is_unique_ignoring_case()
    {
        await CreatePromotionAsync("TET2027");
        await AssertConflictAsync(await PostPromotionAsync(PromotionBody("tet2027")), "Code already exists.");

        var responses = await Task.WhenAll(PostPromotionAsync(PromotionBody("RACE")), PostPromotionAsync(PromotionBody("race")));

        Assert.Equal([HttpStatusCode.Created, HttpStatusCode.Conflict], responses.Select(r => r.StatusCode).Order());
    }

    // ---------- update ----------

    [Fact]
    public async Task PROMO_UPDATE_01_changes_everything_except_code_and_used_count()
    {
        var created = await CreatePromotionAsync("TET2027", ("maxDiscount", 1000));
        await SetUsedCountAsync(created.Id, 1);

        var updated = await ReadAsync<Promotion>(await PutPromotionAsync(created.Id, PromotionBody("OTHER",
            ("type", "Amount"), ("value", 300000), ("minSubtotal", 1000000), ("usageLimit", 5), ("isActive", false), ("usedCount", 99))));

        Assert.Equal(
            created with { Type = "Amount", Value = 300000, MaxDiscount = null, MinSubtotal = 1000000, UsageLimit = 5, IsActive = false, UsedCount = 1, Status = "Disabled" },
            updated);
        Assert.Equal(updated, await GetPromotionAsync(created.Id));
    }

    [Fact]
    public async Task PROMO_UPDATE_02_existing_orders_keep_their_discount()
    {
        var p1 = await CreateAsync(("price", 10000000m));
        var an = await RegisterCustomerAsync();
        var promotion = await CreatePromotionAsync();
        var order = await PlaceWithCodeAsync("TET2027", an.Token, (p1.Id, 1));

        await ReadAsync<Promotion>(await PutPromotionAsync(promotion.Id, PromotionBody("TET2027", ("value", 50), ("isActive", false))));

        var after = await GetOrderAsync(order.Id, an.Token);
        Assert.Equal((1000000m, 9000000m, "TET2027"), (after.Discount, after.Total, after.PromotionCode));
    }

    [Fact]
    public async Task PROMO_UPDATE_03_bad_value_returns_400_and_unknown_id_404()
    {
        var created = await CreatePromotionAsync();

        await RegisterTests.AssertValidationErrorAsync(await PutPromotionAsync(created.Id, PromotionBody("TET2027", ("value", 0))), "value");
        Assert.Equal(created, await GetPromotionAsync(created.Id));
        Assert.Equal(HttpStatusCode.NotFound, (await PutPromotionAsync(999, PromotionBody())).StatusCode);
    }

    // ---------- delete ----------

    [Fact]
    public async Task PROMO_DELETE_01_removes_an_unused_code()
    {
        var created = await CreatePromotionAsync();

        Assert.Equal(HttpStatusCode.NoContent, (await DeletePromotionAsync(created.Id)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await GetAsync($"{PromotionsPath}/{created.Id}", "admin")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await DeletePromotionAsync(created.Id)).StatusCode);
    }

    [Fact]
    public async Task PROMO_DELETE_02_a_code_with_a_cancelled_order_stays()
    {
        var p1 = await CreateAsync();
        var an = await RegisterCustomerAsync();
        var created = await CreatePromotionAsync();
        var order = await PlaceWithCodeAsync("TET2027", an.Token, (p1.Id, 1));
        Assert.Equal(HttpStatusCode.OK, (await CancelAsync(order.Id, an.Token)).StatusCode);

        await AssertConflictAsync(await DeletePromotionAsync(created.Id), "This code has been used. Turn it off instead.");
        Assert.Equal(created, await GetPromotionAsync(created.Id));
    }
}
