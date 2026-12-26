using System.Net;
using System.Net.Http.Json;
using ShopLaptop.Core.Auth;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Api.Products;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Orders;

// Shared helpers for docs/api/orders.md. Products come from ProductTestBase (created through the products API).
public abstract class OrderTestBase(ApiFactory factory) : ProductTestBase(factory)
{
    public const string OrdersPath = "/api/orders";

    public static readonly string[] SummaryFieldsOfOrder = ["id", "userId", "customerEmail", "status", "total", "itemCount", "createdAt"];

    protected sealed record Customer(string Token, string Id, string Email);
    protected sealed record OrderItem(int ProductId, string ProductName, decimal UnitPrice, int Quantity, decimal LineTotal);
    protected sealed record Order(
        int Id, string UserId, string CustomerEmail, string Status, string ShippingName, string ShippingPhone,
        string ShippingAddress, decimal Subtotal, string? PromotionCode, decimal Discount, decimal Total, DateTime CreatedAt,
        List<OrderItem> Items);
    protected sealed record OrderSummary(int Id, string UserId, string CustomerEmail, string Status, decimal Total, int ItemCount, DateTime CreatedAt);
    protected sealed record OrderPage(List<OrderSummary> Items, int Page, int PageSize, int TotalCount);

    protected async Task<Customer> RegisterCustomerAsync(string email = "an@example.com", string fullName = "Nguyen Van An")
    {
        var response = await Client.RegisterAsync(AuthApi.RegisterBody(email, fullName: fullName));
        response.EnsureSuccessStatusCode();
        var auth = (await response.Content.ReadFromJsonAsync<AuthResponse>())!;
        return new Customer(auth.AccessToken, auth.User.Id, auth.User.Email);
    }

    protected static Dictionary<string, object?> OrderBody(params (int ProductId, int Quantity)[] lines) => new()
    {
        ["shippingName"] = "Nguyen Van An",
        ["shippingPhone"] = "090 123 4567",
        ["shippingAddress"] = "12 Nguyen Hue, District 1, HCMC",
        ["items"] = lines.Select(l => new Dictionary<string, object?> { ["productId"] = l.ProductId, ["quantity"] = l.Quantity }).ToList(),
    };

    protected Task<HttpResponseMessage> PostOrderAsync(object body, string? token)
        => SendAsync(HttpMethod.Post, OrdersPath, token, body);

    protected async Task<Order> PlaceOrderAsync(string token, params (int ProductId, int Quantity)[] lines)
    {
        var response = await PostOrderAsync(OrderBody(lines), token);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<Order>())!;
    }

    // Straight to the DB, because the API always places an order now and as Pending.
    protected async Task<int> InsertOrderAsync(string userId, string status, decimal total, DateTime? placedAt = null)
        => await ScalarAsync<int>(
            """
            INSERT INTO "Orders" ("UserId", "Status", "ShippingName", "ShippingPhone", "ShippingAddress", "Total", "CreatedAt")
            VALUES ($1, $2, 'An', '0901234567', 'HCMC', $3, $4) RETURNING "Id"
            """, userId, status, total, placedAt ?? DateTime.UtcNow);

    protected Task<HttpResponseMessage> GetOrderResponseAsync(int id, string? token)
        => SendAsync(HttpMethod.Get, $"{OrdersPath}/{id}", token);

    protected async Task<Order> GetOrderAsync(int id, string token)
    {
        var response = await GetOrderResponseAsync(id, token);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<Order>())!;
    }

    protected Task<HttpResponseMessage> ListOrdersResponseAsync(string query, string? token)
        => SendAsync(HttpMethod.Get, OrdersPath + query, token);

    protected async Task<OrderPage> ListOrdersAsync(string query, string token)
    {
        var response = await ListOrdersResponseAsync(query, token);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<OrderPage>())!;
    }

    protected Task<HttpResponseMessage> CancelAsync(int id, string? token)
        => SendAsync(HttpMethod.Post, $"{OrdersPath}/{id}/cancel", token);

    protected async Task<HttpResponseMessage> SetStatusAsync(int id, string status, string? token = "admin")
        => await SendAsync(HttpMethod.Put, $"{OrdersPath}/{id}/status", await TokenAsync(token), new { status });

    protected async Task<int> StockAsync(int productId) => (await GetProductAsync(productId, "admin")).Stock;

    protected async Task<int> AllOrdersCountAsync() => (await ListOrdersAsync("?all=true", (await TokenAsync("admin"))!)).TotalCount;
}
