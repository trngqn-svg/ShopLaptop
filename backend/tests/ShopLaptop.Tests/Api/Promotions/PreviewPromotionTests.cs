using System.Net;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Promotions;

// Acceptance criteria PROMO-PREVIEW-* from docs/api/promotions.md.
public class PreviewPromotionTests(ApiFactory factory) : PromotionTestBase(factory)
{
    [Fact]
    public async Task PROMO_PREVIEW_01_uses_the_sale_price_and_rounds_down()
    {
        var p1 = await CreateAsync(("price", 10000000m));
        await SetSaleAsync(p1.Id, 9999999m);
        var promotion = await CreatePromotionAsync();
        var an = await RegisterCustomerAsync();

        var response = await SendAsync(HttpMethod.Post, PreviewPath, an.Token,
            new { code = "tet2027", items = new[] { new { productId = p1.Id, quantity = 1, price = 1 } } });

        Assert.Equal(new Preview("TET2027", 9999999m, 999999m, 9000000m), await ReadAsync<Preview>(response));
        Assert.Equal(0, (await GetPromotionAsync(promotion.Id)).UsedCount);
    }

    [Fact]
    public async Task PROMO_PREVIEW_02_discount_is_capped_by_max_discount_and_subtotal()
    {
        var p1 = await CreateAsync(("price", 10000000m));
        var an = await RegisterCustomerAsync();
        await CreatePromotionAsync("CAPPED", ("maxDiscount", 500000));
        await CreatePromotionAsync("FLAT", ("type", "Amount"), ("value", 300000));
        await CreatePromotionAsync("HUGE", ("type", "Amount"), ("value", 99999999));
        await CreatePromotionAsync("FREE", ("value", 100));

        foreach (var (code, discount) in new[] { ("CAPPED", 500000m), ("FLAT", 300000m), ("HUGE", 10000000m), ("FREE", 10000000m) })
            Assert.Equal(new Preview(code, 10000000m, discount, 10000000m - discount),
                await ReadAsync<Preview>(await PreviewAsync(code, an.Token, (p1.Id, 1))));
    }

    [Fact]
    public async Task PROMO_PREVIEW_03_unknown_disabled_and_scheduled_look_the_same()
    {
        var p1 = await CreateAsync();
        var an = await RegisterCustomerAsync();
        await CreatePromotionAsync("DISABLED", ("isActive", false));
        await CreatePromotionAsync("SCHEDULED", ("startsAt", DateTime.UtcNow.AddDays(1)));

        var bodies = new List<string>();
        foreach (var code in new[] { "UNKNOWN", "DISABLED", "SCHEDULED" })
        {
            var problem = await AssertNotUsableAsync(await PreviewAsync(code, an.Token, (p1.Id, 1)), "Unknown");
            problem.AsObject().Remove("traceId"); // differs per request
            bodies.Add(problem.ToJsonString());
        }
        Assert.Single(bodies.Distinct());
    }

    [Fact]
    public async Task PROMO_PREVIEW_04_other_failures_have_their_own_reason()
    {
        var p1 = await CreateAsync(("price", 10000000m));
        var an = await RegisterCustomerAsync();
        await CreatePromotionAsync("ENDSNOW", ("endsAt", DateTime.UtcNow));
        await CreatePromotionAsync("ENDED", ("endsAt", DateTime.UtcNow.AddDays(-1)));
        var usedUp = await CreatePromotionAsync("USEDUP", ("usageLimit", 1));
        await SetUsedCountAsync(usedUp.Id, 1);
        await CreatePromotionAsync("MINE");
        await PlaceWithCodeAsync("MINE", an.Token, (p1.Id, 1));
        await CreatePromotionAsync("BIG", ("minSubtotal", 10000001));

        async Task<JsonNode> Reason(string code, string reason)
            => await AssertNotUsableAsync(await PreviewAsync(code, an.Token, (p1.Id, 1)), reason);

        await Reason("ENDSNOW", "Expired");
        await Reason("ENDED", "Expired");
        await Reason("USEDUP", "UsedUp");
        await Reason("MINE", "AlreadyUsed");
        Assert.Equal(10000001m, (decimal)(await Reason("BIG", "MinimumNotMet"))["minSubtotal"]!);
    }

    [Fact]
    public async Task PROMO_PREVIEW_05_the_limits_themselves_are_included()
    {
        var p1 = await CreateAsync(("price", 10000000m));
        var an = await RegisterCustomerAsync();
        await CreatePromotionAsync("EDGE", ("startsAt", DateTime.UtcNow), ("minSubtotal", 10000000));

        Assert.Equal(1000000m, (await ReadAsync<Preview>(await PreviewAsync("EDGE", an.Token, (p1.Id, 1)))).Discount);
    }

    [Fact]
    public async Task PROMO_PREVIEW_06_bad_input_returns_400_and_no_token_401()
    {
        var p1 = await CreateAsync();
        var hidden = await CreateAsync(("isActive", false));
        var an = await RegisterCustomerAsync();
        await CreatePromotionAsync();

        await RegisterTests.AssertValidationErrorAsync(await PreviewAsync("  ", an.Token, (p1.Id, 1)), "code");
        await RegisterTests.AssertValidationErrorAsync(await PreviewAsync("TET2027", an.Token), "items");
        await RegisterTests.AssertValidationErrorAsync(await PreviewAsync("TET2027", an.Token, (hidden.Id, 1)), "items[0].productId");
        Assert.Equal(HttpStatusCode.Unauthorized, (await PreviewAsync("TET2027", null, (p1.Id, 1))).StatusCode);
    }
}
