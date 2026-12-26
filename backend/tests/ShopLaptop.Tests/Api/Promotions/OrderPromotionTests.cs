using System.Net;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Promotions;

// Acceptance criteria ORD-PROMO-* from docs/api/orders.md.
public class OrderPromotionTests(ApiFactory factory) : PromotionTestBase(factory)
{
    private async Task<int> UsedCountAsync(Promotion promotion) => (await GetPromotionAsync(promotion.Id)).UsedCount;

    [Fact]
    public async Task ORD_PROMO_01_the_order_is_charged_and_stored_with_the_discount()
    {
        var p1 = await CreateAsync(("price", 10000000m));
        var promotion = await CreatePromotionAsync();
        var an = await RegisterCustomerAsync();
        var body = OrderBody((p1.Id, 2));
        body["promotionCode"] = "tet2027";
        body["expectedTotal"] = 18000000m;

        var placed = await ReadAsync<Order>(await PostOrderAsync(body, an.Token), HttpStatusCode.Created);

        foreach (var order in new[] { placed, await GetOrderAsync(placed.Id, an.Token) })
            Assert.Equal((20000000m, "TET2027", 2000000m, 18000000m), (order.Subtotal, order.PromotionCode, order.Discount, order.Total));
        Assert.Equal(1, await UsedCountAsync(promotion));
    }

    [Fact]
    public async Task ORD_PROMO_02_no_or_blank_code_means_no_discount()
    {
        var p1 = await CreateAsync(("price", 10000000m));
        var an = await RegisterCustomerAsync();

        foreach (var order in new[] { await PlaceOrderAsync(an.Token, (p1.Id, 1)), await PlaceWithCodeAsync("  ", an.Token, (p1.Id, 1)) })
            Assert.Equal((10000000m, null, 0m, 10000000m), (order.Subtotal, order.PromotionCode, order.Discount, order.Total));
    }

    [Fact]
    public async Task ORD_PROMO_03_an_unusable_code_places_no_order()
    {
        var p1 = await CreateAsync(("price", 10000000m), ("stock", 5));
        var an = await RegisterCustomerAsync();
        var expired = await CreatePromotionAsync("EXPIRED", ("endsAt", DateTime.UtcNow.AddDays(-1)));
        var usedUp = await CreatePromotionAsync("USEDUP", ("usageLimit", 1));
        await SetUsedCountAsync(usedUp.Id, 1);
        var mine = await CreatePromotionAsync("MINE");
        await PlaceWithCodeAsync("MINE", an.Token, (p1.Id, 1));
        var big = await CreatePromotionAsync("BIG", ("minSubtotal", 10000001));

        foreach (var (code, reason) in new[]
                 {
                     ("UNKNOWN", "Unknown"), ("EXPIRED", "Expired"), ("USEDUP", "UsedUp"), ("MINE", "AlreadyUsed"), ("BIG", "MinimumNotMet"),
                 })
            await AssertNotUsableAsync(await OrderWithCodeAsync(code, an.Token, (p1.Id, 1)), reason);

        Assert.Equal(1, await AllOrdersCountAsync()); // only the one that used MINE
        Assert.Equal(4, await StockAsync(p1.Id));
        Assert.Equal(0, await UsedCountAsync(expired));
        Assert.Equal(1, await UsedCountAsync(usedUp));
        Assert.Equal(1, await UsedCountAsync(mine));
        Assert.Equal(0, await UsedCountAsync(big));
    }

    [Fact]
    public async Task ORD_PROMO_04_expected_total_is_compared_after_the_discount()
    {
        var p1 = await CreateAsync(("price", 10000000m));
        var promotion = await CreatePromotionAsync();
        var an = await RegisterCustomerAsync();
        var body = OrderBody((p1.Id, 1));
        body["promotionCode"] = "TET2027";
        body["expectedTotal"] = 10000000m;

        var response = await PostOrderAsync(body, an.Token);

        await AssertConflictAsync(response, "Prices have changed.");
        Assert.Equal(9000000m, (decimal)JsonNode.Parse(await response.Content.ReadAsStringAsync())!["total"]!);
        Assert.Equal(0, await UsedCountAsync(promotion));
        Assert.Equal(0, await AllOrdersCountAsync());
    }

    [Fact]
    public async Task ORD_PROMO_05_short_stock_counts_no_use()
    {
        var p1 = await CreateAsync(("stock", 1));
        var promotion = await CreatePromotionAsync();
        var an = await RegisterCustomerAsync();

        await AssertConflictAsync(await OrderWithCodeAsync("TET2027", an.Token, (p1.Id, 2)), "Not enough stock.");

        Assert.Equal(0, await UsedCountAsync(promotion));
    }

    [Fact]
    public async Task ORD_PROMO_06_two_customers_cannot_share_the_last_use()
    {
        var p1 = await CreateAsync();
        var promotion = await CreatePromotionAsync("LAST", ("usageLimit", 1));
        var an = await RegisterCustomerAsync("an@example.com");
        var binh = await RegisterCustomerAsync("binh@example.com");

        var responses = await Task.WhenAll(
            OrderWithCodeAsync("LAST", an.Token, (p1.Id, 1)), OrderWithCodeAsync("LAST", binh.Token, (p1.Id, 1)));

        await AssertNotUsableAsync(Assert.Single(responses, r => r.StatusCode != HttpStatusCode.Created), "UsedUp");
        Assert.Equal(1, await AllOrdersCountAsync());
        Assert.Equal(1, await UsedCountAsync(promotion));
    }

    [Fact]
    public async Task ORD_PROMO_07_one_customer_cannot_use_a_code_twice_at_once()
    {
        var p1 = await CreateAsync();
        var promotion = await CreatePromotionAsync();
        var an = await RegisterCustomerAsync();

        var responses = await Task.WhenAll(
            OrderWithCodeAsync("TET2027", an.Token, (p1.Id, 1)), OrderWithCodeAsync("TET2027", an.Token, (p1.Id, 1)));

        await AssertNotUsableAsync(Assert.Single(responses, r => r.StatusCode != HttpStatusCode.Created), "AlreadyUsed");
        Assert.Equal(1, await UsedCountAsync(promotion));
    }

    [Fact]
    public async Task ORD_PROMO_08_cancelling_gives_the_use_back()
    {
        var p1 = await CreateAsync(("price", 10000000m));
        var promotion = await CreatePromotionAsync("ONCE", ("usageLimit", 1));
        var an = await RegisterCustomerAsync();
        var first = await PlaceWithCodeAsync("ONCE", an.Token, (p1.Id, 1));

        var cancelled = await ReadAsync<Order>(await CancelAsync(first.Id, an.Token));

        Assert.Equal(("ONCE", 1000000m), (cancelled.PromotionCode, cancelled.Discount));
        Assert.Equal(0, await UsedCountAsync(promotion));
        await PlaceWithCodeAsync("ONCE", an.Token, (p1.Id, 1));
        Assert.Equal(1, await UsedCountAsync(promotion));
    }

    [Fact]
    public async Task ORD_PROMO_09_an_admin_cancelling_gives_the_use_back()
    {
        var p1 = await CreateAsync();
        var promotion = await CreatePromotionAsync();
        var an = await RegisterCustomerAsync("an@example.com");
        var binh = await RegisterCustomerAsync("binh@example.com");
        var order = await PlaceWithCodeAsync("TET2027", an.Token, (p1.Id, 1));
        await PlaceWithCodeAsync("TET2027", binh.Token, (p1.Id, 1));

        await MoveAsync(order.Id, "Confirmed", "Cancelled");

        Assert.Equal(1, await UsedCountAsync(promotion));
    }

    [Fact]
    public async Task ORD_PROMO_10_a_total_can_be_zero()
    {
        var p1 = await CreateAsync(("price", 10000000m));
        await CreatePromotionAsync("FREE", ("value", 100));
        var an = await RegisterCustomerAsync();

        var order = await PlaceWithCodeAsync("FREE", an.Token, (p1.Id, 1));

        Assert.Equal((10000000m, 10000000m, 0m), (order.Subtotal, order.Discount, order.Total));
    }

    [Fact]
    public async Task ORD_PROMO_11_revenue_is_what_the_customer_paid()
    {
        var p1 = await CreateAsync(("price", 10000000m));
        await CreatePromotionAsync();
        var an = await RegisterCustomerAsync();
        var order = await PlaceWithCodeAsync("TET2027", an.Token, (p1.Id, 2));
        await MoveAsync(order.Id, "Confirmed", "Shipping", "Delivered");

        var dashboard = JsonNode.Parse(await (await GetAsync("/api/dashboard", "admin")).Content.ReadAsStringAsync())!;
        var customer = JsonNode.Parse(await (await GetAsync($"/api/customers/{an.Id}", "admin")).Content.ReadAsStringAsync())!;

        Assert.Equal(18000000m, (decimal)dashboard["sales"]!["revenue"]!);
        Assert.Equal(18000000m, (decimal)customer["totalSpent"]!);
    }

    [Fact]
    public async Task ORD_PROMO_12_client_amounts_are_ignored()
    {
        var p1 = await CreateAsync(("price", 10000000m));
        var an = await RegisterCustomerAsync();
        var body = OrderBody((p1.Id, 1));
        body["discount"] = 9999999m;
        body["subtotal"] = 1m;

        var order = await ReadAsync<Order>(await PostOrderAsync(body, an.Token), HttpStatusCode.Created);

        Assert.Equal((10000000m, 0m, 10000000m), (order.Subtotal, order.Discount, order.Total));
    }
}
