using System.Net;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Orders;

// Acceptance criteria ORD-GET-* from docs/api/orders.md.
public class GetOrderTests(ApiFactory factory) : OrderTestBase(factory)
{
    [Fact]
    public async Task ORD_GET_01_owner_reads_order_with_items()
    {
        var p1 = await CreateAsync();
        var an = await RegisterCustomerAsync();
        var placed = await PlaceOrderAsync(an.Token, (p1.Id, 2));

        var order = await GetOrderAsync(placed.Id, an.Token);

        Assert.Equal(placed with { Items = null! }, order with { Items = null! });
        Assert.Equal(placed.Items, order.Items);
    }

    [Fact]
    public async Task ORD_GET_02_someone_elses_order_returns_404()
    {
        var p1 = await CreateAsync();
        var an = await RegisterCustomerAsync("an@example.com");
        var binh = await RegisterCustomerAsync("binh@example.com");
        var order = await PlaceOrderAsync(an.Token, (p1.Id, 1));

        Assert.Equal(HttpStatusCode.NotFound, (await GetOrderResponseAsync(order.Id, binh.Token)).StatusCode);
    }

    [Fact]
    public async Task ORD_GET_03_admin_reads_any_order()
    {
        var p1 = await CreateAsync();
        var an = await RegisterCustomerAsync();
        var order = await PlaceOrderAsync(an.Token, (p1.Id, 1));

        Assert.Equal(HttpStatusCode.OK, (await GetOrderResponseAsync(order.Id, await TokenAsync("admin"))).StatusCode);
    }

    [Fact]
    public async Task ORD_GET_04_unknown_id_returns_404()
    {
        var an = await RegisterCustomerAsync();

        Assert.Equal(HttpStatusCode.NotFound, (await GetOrderResponseAsync(999, an.Token)).StatusCode);
    }

    [Fact]
    public async Task ORD_GET_05_without_token_returns_401()
    {
        var p1 = await CreateAsync();
        var an = await RegisterCustomerAsync();
        var order = await PlaceOrderAsync(an.Token, (p1.Id, 1));

        Assert.Equal(HttpStatusCode.Unauthorized, (await GetOrderResponseAsync(order.Id, null)).StatusCode);
    }
}
