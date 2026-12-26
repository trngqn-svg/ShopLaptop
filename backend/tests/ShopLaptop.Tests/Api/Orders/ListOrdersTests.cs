using System.Net;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Orders;

// Acceptance criteria ORD-LIST-* from docs/api/orders.md.
public class ListOrdersTests(ApiFactory factory) : OrderTestBase(factory)
{
    [Fact]
    public async Task ORD_LIST_01_returns_only_own_orders_newest_first()
    {
        var p1 = await CreateAsync();
        var an = await RegisterCustomerAsync("an@example.com");
        var binh = await RegisterCustomerAsync("binh@example.com");
        var first = await PlaceOrderAsync(an.Token, (p1.Id, 1));
        await PlaceOrderAsync(binh.Token, (p1.Id, 1));
        var second = await PlaceOrderAsync(an.Token, (p1.Id, 1));

        var response = await ListOrdersResponseAsync("", an.Token);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = JsonNode.Parse(await response.Content.ReadAsStringAsync())!;
        Assert.Equal([second.Id, first.Id], json["items"]!.AsArray().Select(i => (int)i!["id"]!));
        Assert.Equal(2, (int)json["totalCount"]!);
        foreach (var item in json["items"]!.AsArray()) AssertHasFields(item, SummaryFieldsOfOrder);
    }

    [Fact]
    public async Task ORD_LIST_02_item_count_is_sum_of_quantities()
    {
        var p1 = await CreateAsync();
        var p2 = await CreateAsync();
        var an = await RegisterCustomerAsync();
        var order = await PlaceOrderAsync(an.Token, (p1.Id, 2), (p2.Id, 1));

        var summary = (await ListOrdersAsync("", an.Token)).Items.Single();

        Assert.Equal(3, summary.ItemCount);
        Assert.Equal(order.Total, summary.Total);
    }

    [Fact]
    public async Task ORD_LIST_03_empty()
    {
        var an = await RegisterCustomerAsync();

        var page = await ListOrdersAsync("", an.Token);

        Assert.Empty(page.Items);
        Assert.Equal(0, page.TotalCount);
    }

    [Fact]
    public async Task ORD_LIST_04_pages()
    {
        var p1 = await CreateAsync();
        var an = await RegisterCustomerAsync();
        var oldest = await PlaceOrderAsync(an.Token, (p1.Id, 1));
        await PlaceOrderAsync(an.Token, (p1.Id, 1));
        await PlaceOrderAsync(an.Token, (p1.Id, 1));

        var page = await ListOrdersAsync("?page=2&pageSize=2", an.Token);

        Assert.Equal([oldest.Id], page.Items.Select(o => o.Id));
        Assert.Equal(3, page.TotalCount);
    }

    [Fact]
    public async Task ORD_LIST_05_filters_by_status()
    {
        var p1 = await CreateAsync();
        var an = await RegisterCustomerAsync();
        await PlaceOrderAsync(an.Token, (p1.Id, 1));
        var cancelled = await PlaceOrderAsync(an.Token, (p1.Id, 1));
        Assert.Equal(HttpStatusCode.OK, (await CancelAsync(cancelled.Id, an.Token)).StatusCode);

        var page = await ListOrdersAsync("?status=Cancelled", an.Token);

        Assert.Equal([cancelled.Id], page.Items.Select(o => o.Id));
    }

    [Fact]
    public async Task ORD_LIST_06_admin_lists_everyone_with_emails()
    {
        var p1 = await CreateAsync();
        var an = await RegisterCustomerAsync("an@example.com");
        var binh = await RegisterCustomerAsync("binh@example.com");
        var a = await PlaceOrderAsync(an.Token, (p1.Id, 1));
        var b = await PlaceOrderAsync(binh.Token, (p1.Id, 1));

        var page = await ListOrdersAsync("?all=true", (await TokenAsync("admin"))!);

        Assert.Equal(2, page.TotalCount);
        Assert.Equal("an@example.com", page.Items.Single(o => o.Id == a.Id).CustomerEmail);
        Assert.Equal("binh@example.com", page.Items.Single(o => o.Id == b.Id).CustomerEmail);
    }

    [Fact]
    public async Task ORD_LIST_07_all_as_customer_returns_403()
    {
        var an = await RegisterCustomerAsync();

        Assert.Equal(HttpStatusCode.Forbidden, (await ListOrdersResponseAsync("?all=true", an.Token)).StatusCode);
    }

    [Fact]
    public async Task ORD_LIST_08_without_token_returns_401()
        => Assert.Equal(HttpStatusCode.Unauthorized, (await ListOrdersResponseAsync("", null)).StatusCode);

    [Fact]
    public async Task ORD_LIST_09_unknown_status_returns_400()
    {
        var an = await RegisterCustomerAsync();

        await RegisterTests.AssertValidationErrorAsync(await ListOrdersResponseAsync("?status=Lost", an.Token), "status");
    }

    [Fact]
    public async Task ORD_LIST_10_admin_filters_by_user()
    {
        var an = await RegisterCustomerAsync("an@example.com");
        var binh = await RegisterCustomerAsync("binh@example.com");
        var pending = await InsertOrderAsync(an.Id, "Pending", 1000);
        var cancelled = await InsertOrderAsync(an.Id, "Cancelled", 1000);
        await InsertOrderAsync(binh.Id, "Pending", 1000);
        var admin = (await TokenAsync("admin"))!;

        var all = await ListOrdersAsync($"?all=true&userId={an.Id}", admin);
        var onlyPending = await ListOrdersAsync($"?all=true&userId={an.Id}&status=Pending", admin);

        Assert.Equal([cancelled, pending], all.Items.Select(o => o.Id));
        Assert.Equal(2, all.TotalCount);
        Assert.Equal([pending], onlyPending.Items.Select(o => o.Id));
    }

    [Fact]
    public async Task ORD_LIST_11_unknown_user_has_no_orders()
    {
        await InsertOrderAsync((await RegisterCustomerAsync()).Id, "Pending", 1000);

        Assert.Empty((await ListOrdersAsync("?all=true&userId=unknown", (await TokenAsync("admin"))!)).Items);
    }

    [Fact]
    public async Task ORD_LIST_12_customer_cannot_filter_by_user()
    {
        var an = await RegisterCustomerAsync("an@example.com");
        var binh = await RegisterCustomerAsync("binh@example.com");

        Assert.Equal(HttpStatusCode.Forbidden, (await ListOrdersResponseAsync($"?all=true&userId={binh.Id}", an.Token)).StatusCode);
    }

    [Fact]
    public async Task ORD_LIST_13_user_filter_needs_all()
    {
        var an = await RegisterCustomerAsync("an@example.com");
        var binh = await RegisterCustomerAsync("binh@example.com");

        foreach (var token in new[] { an.Token, await TokenAsync("admin") })
            await RegisterTests.AssertValidationErrorAsync(await ListOrdersResponseAsync($"?userId={binh.Id}", token), "userId");
    }
}
