using System.Net;
using System.Net.Http.Json;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Orders;

// Acceptance criteria ORD-STATUS-* from docs/api/orders.md.
public class UpdateOrderStatusTests(ApiFactory factory) : OrderTestBase(factory)
{
    private const string InvalidTitle = "Invalid status transition.";

    [Fact]
    public async Task ORD_STATUS_01_walks_the_happy_path_without_touching_stock()
    {
        var (order, productId, customer) = await PlaceAsync(stock: 5, quantity: 2);

        foreach (var status in new[] { "Confirmed", "Shipping", "Delivered" })
        {
            var response = await SetStatusAsync(order.Id, status);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.Equal(status, (await response.Content.ReadFromJsonAsync<Order>())!.Status);
            Assert.Equal(3, await StockAsync(productId));
        }
        Assert.Equal("Delivered", (await GetOrderAsync(order.Id, customer.Token)).Status);
    }

    [Fact]
    public async Task ORD_STATUS_02_cancelling_confirmed_order_returns_stock()
    {
        var (order, productId, _) = await PlaceAsync(stock: 5, quantity: 2);
        await MoveAsync(order.Id, "Confirmed");

        var response = await SetStatusAsync(order.Id, "Cancelled");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Cancelled", (await response.Content.ReadFromJsonAsync<Order>())!.Status);
        Assert.Equal(5, await StockAsync(productId));
    }

    [Fact]
    public async Task ORD_STATUS_03_skipping_a_step_returns_409()
    {
        var (order, _, customer) = await PlaceAsync();

        await AssertConflictAsync(await SetStatusAsync(order.Id, "Shipping"), InvalidTitle);
        Assert.Equal("Pending", (await GetOrderAsync(order.Id, customer.Token)).Status);
    }

    [Fact]
    public async Task ORD_STATUS_04_cannot_cancel_while_shipping()
    {
        var (order, productId, _) = await PlaceAsync(stock: 5, quantity: 2);
        await MoveAsync(order.Id, "Confirmed", "Shipping");

        await AssertConflictAsync(await SetStatusAsync(order.Id, "Cancelled"), InvalidTitle);
        Assert.Equal(3, await StockAsync(productId));
    }

    [Fact]
    public async Task ORD_STATUS_05_delivered_is_final()
    {
        var (order, _, _) = await PlaceAsync();
        await MoveAsync(order.Id, "Confirmed", "Shipping", "Delivered");

        await AssertConflictAsync(await SetStatusAsync(order.Id, "Pending"), InvalidTitle);
    }

    [Fact]
    public async Task ORD_STATUS_06_same_status_returns_409()
    {
        var (order, _, _) = await PlaceAsync();

        await AssertConflictAsync(await SetStatusAsync(order.Id, "Pending"), InvalidTitle);
    }

    [Fact]
    public async Task ORD_STATUS_07_unknown_status_returns_400()
    {
        var (order, _, _) = await PlaceAsync();

        await RegisterTests.AssertValidationErrorAsync(await SetStatusAsync(order.Id, "Lost"), "status");
    }

    [Fact]
    public async Task ORD_STATUS_08_unknown_order_returns_404()
        => Assert.Equal(HttpStatusCode.NotFound, (await SetStatusAsync(999, "Confirmed")).StatusCode);

    [Fact]
    public async Task ORD_STATUS_09_owner_as_customer_returns_403()
    {
        var (order, _, customer) = await PlaceAsync();

        Assert.Equal(HttpStatusCode.Forbidden, (await SetStatusAsync(order.Id, "Confirmed", customer.Token)).StatusCode);
    }

    [Fact]
    public async Task ORD_STATUS_10_without_token_returns_401()
    {
        var (order, _, _) = await PlaceAsync();

        Assert.Equal(HttpStatusCode.Unauthorized, (await SetStatusAsync(order.Id, "Confirmed", null)).StatusCode);
    }

    private async Task<(Order Order, int ProductId, Customer Customer)> PlaceAsync(int stock = 10, int quantity = 1)
    {
        var product = await CreateAsync(("stock", stock));
        var customer = await RegisterCustomerAsync();
        return (await PlaceOrderAsync(customer.Token, (product.Id, quantity)), product.Id, customer);
    }

    private async Task MoveAsync(int orderId, params string[] statuses)
    {
        foreach (var status in statuses) Assert.Equal(HttpStatusCode.OK, (await SetStatusAsync(orderId, status)).StatusCode);
    }
}
