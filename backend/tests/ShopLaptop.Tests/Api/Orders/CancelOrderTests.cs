using System.Net;
using System.Net.Http.Json;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Orders;

// Acceptance criteria ORD-CANCEL-* from docs/api/orders.md.
public class CancelOrderTests(ApiFactory factory) : OrderTestBase(factory)
{
    private const string NotPendingTitle = "Only pending orders can be cancelled.";

    [Fact]
    public async Task ORD_CANCEL_01_cancels_pending_order_and_returns_stock()
    {
        var p1 = await CreateAsync(("stock", 5));
        var an = await RegisterCustomerAsync();
        var order = await PlaceOrderAsync(an.Token, (p1.Id, 2));
        Assert.Equal(3, await StockAsync(p1.Id));

        var response = await CancelAsync(order.Id, an.Token);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Cancelled", (await response.Content.ReadFromJsonAsync<Order>())!.Status);
        Assert.Equal(5, await StockAsync(p1.Id));
    }

    [Fact]
    public async Task ORD_CANCEL_02_confirmed_order_returns_409()
    {
        var p1 = await CreateAsync(("stock", 5));
        var an = await RegisterCustomerAsync();
        var order = await PlaceOrderAsync(an.Token, (p1.Id, 2));
        Assert.Equal(HttpStatusCode.OK, (await SetStatusAsync(order.Id, "Confirmed")).StatusCode);

        var response = await CancelAsync(order.Id, an.Token);

        await AssertConflictAsync(response, NotPendingTitle);
        Assert.Equal("Confirmed", (await GetOrderAsync(order.Id, an.Token)).Status);
        Assert.Equal(3, await StockAsync(p1.Id));
    }

    [Fact]
    public async Task ORD_CANCEL_03_cancelling_twice_returns_409_and_stock_once()
    {
        var p1 = await CreateAsync(("stock", 5));
        var an = await RegisterCustomerAsync();
        var order = await PlaceOrderAsync(an.Token, (p1.Id, 2));
        Assert.Equal(HttpStatusCode.OK, (await CancelAsync(order.Id, an.Token)).StatusCode);

        var response = await CancelAsync(order.Id, an.Token);

        await AssertConflictAsync(response, NotPendingTitle);
        Assert.Equal(5, await StockAsync(p1.Id));
    }

    [Fact]
    public async Task ORD_CANCEL_04_someone_elses_order_returns_404()
    {
        var p1 = await CreateAsync();
        var an = await RegisterCustomerAsync("an@example.com");
        var binh = await RegisterCustomerAsync("binh@example.com");
        var order = await PlaceOrderAsync(an.Token, (p1.Id, 1));

        var response = await CancelAsync(order.Id, binh.Token);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("Pending", (await GetOrderAsync(order.Id, an.Token)).Status);
    }

    [Fact]
    public async Task ORD_CANCEL_05_returns_stock_to_inactive_product()
    {
        var p1 = await CreateAsync(("stock", 5));
        var an = await RegisterCustomerAsync();
        var order = await PlaceOrderAsync(an.Token, (p1.Id, 2));
        Assert.Equal(HttpStatusCode.NoContent, (await DeleteAsync(p1.Id)).StatusCode);

        var response = await CancelAsync(order.Id, an.Token);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(5, await StockAsync(p1.Id));
    }

    [Fact]
    public async Task ORD_CANCEL_06_without_token_returns_401()
    {
        var p1 = await CreateAsync();
        var an = await RegisterCustomerAsync();
        var order = await PlaceOrderAsync(an.Token, (p1.Id, 1));

        Assert.Equal(HttpStatusCode.Unauthorized, (await CancelAsync(order.Id, null)).StatusCode);
    }
}
