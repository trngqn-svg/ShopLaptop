using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Orders;

// Acceptance criteria ORD-HIST-* from docs/api/orders.md.
public class OrderStatusHistoryTests(ApiFactory factory) : OrderTestBase(factory)
{
    private const string AdminName = "Administrator"; // from IdentitySeeder
    private const string CustomerName = "Nguyen Van An"; // from RegisterCustomerAsync

    private sealed record Change(string Status, DateTime ChangedAt, bool ByCustomer, string? ChangedBy);
    private sealed record OrderWithHistory(string Status, DateTime CreatedAt, List<Change> StatusHistory);

    private static async Task<OrderWithHistory> ReadAsync(HttpResponseMessage response)
    {
        Assert.True(response.IsSuccessStatusCode, $"status {response.StatusCode}");
        var order = (await response.Content.ReadFromJsonAsync<OrderWithHistory>())!;
        Assert.NotNull(order.StatusHistory);
        return order;
    }

    private async Task<OrderWithHistory> ReadOrderAsync(int id, string? token) => await ReadAsync(await GetOrderResponseAsync(id, token));

    private async Task<(Customer Buyer, int OrderId, int ProductId)> PendingOrderAsync()
    {
        var product = await CreateAsync(("stock", 5));
        var buyer = await RegisterCustomerAsync(fullName: CustomerName);
        return (buyer, (await PlaceOrderAsync(buyer.Token, (product.Id, 2))).Id, product.Id);
    }

    [Fact]
    public async Task ORD_HIST_01_placing_an_order_starts_the_history()
    {
        var product = await CreateAsync();
        var buyer = await RegisterCustomerAsync();

        var response = await PostOrderAsync(OrderBody((product.Id, 1)), buyer.Token);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var json = JsonNode.Parse(await response.Content.ReadAsStringAsync())!;
        var entry = Assert.Single(json["statusHistory"]!.AsArray())!.AsObject();
        Assert.Equal(new[] { "byCustomer", "changedAt", "changedBy", "status" }, entry.Select(f => f.Key).Order());
        foreach (var order in new[] { await ReadAsync(response), await ReadOrderAsync((int)json["id"]!, buyer.Token) })
            Assert.Equal([new Change("Pending", order.CreatedAt, true, null)], order.StatusHistory);
    }

    [Fact]
    public async Task ORD_HIST_02_every_transition_adds_an_entry()
    {
        var (_, id, _) = await PendingOrderAsync();

        OrderWithHistory order = null!;
        foreach (var status in new[] { "Confirmed", "Shipping", "Delivered" })
        {
            order = await ReadAsync(await SetStatusAsync(id, status));
            Assert.Equal(status, order.StatusHistory[^1].Status);
        }

        Assert.Equal(["Pending", "Confirmed", "Shipping", "Delivered"], order.StatusHistory.Select(c => c.Status));
        Assert.Equal(order.StatusHistory.Select(c => c.ChangedAt).Order(), order.StatusHistory.Select(c => c.ChangedAt));
        Assert.InRange(order.StatusHistory[^1].ChangedAt.ToUniversalTime(), DateTime.UtcNow.AddMinutes(-1), DateTime.UtcNow.AddMinutes(1));
        Assert.All(order.StatusHistory.Skip(1), c => Assert.Equal((false, AdminName), (c.ByCustomer, c.ChangedBy)));
    }

    [Fact]
    public async Task ORD_HIST_03_customers_do_not_see_names()
    {
        var (buyer, id, _) = await PendingOrderAsync();
        foreach (var status in new[] { "Confirmed", "Shipping", "Delivered" }) await SetStatusAsync(id, status);

        var history = (await ReadOrderAsync(id, buyer.Token)).StatusHistory;

        Assert.Equal([("Pending", true), ("Confirmed", false), ("Shipping", false), ("Delivered", false)], history.Select(c => (c.Status, c.ByCustomer)));
        Assert.All(history, c => Assert.Null(c.ChangedBy));
    }

    [Fact]
    public async Task ORD_HIST_04_cancelled_by_the_customer()
    {
        var (buyer, id, _) = await PendingOrderAsync();

        var own = await ReadAsync(await CancelAsync(id, buyer.Token));
        var asAdmin = await ReadOrderAsync(id, await TokenAsync("admin"));

        Assert.Equal([("Pending", true, null), ("Cancelled", true, null)], own.StatusHistory.Select(c => (c.Status, c.ByCustomer, c.ChangedBy)));
        Assert.Equal([("Pending", true, CustomerName), ("Cancelled", true, CustomerName)], asAdmin.StatusHistory.Select(c => (c.Status, c.ByCustomer, c.ChangedBy)));
    }

    [Fact]
    public async Task ORD_HIST_05_cancelled_by_the_shop()
    {
        var (buyer, id, _) = await PendingOrderAsync();
        await SetStatusAsync(id, "Confirmed");
        await SetStatusAsync(id, "Cancelled");

        var last = (await ReadOrderAsync(id, buyer.Token)).StatusHistory[^1];

        Assert.Equal(("Cancelled", false, null), (last.Status, last.ByCustomer, last.ChangedBy));
    }

    [Fact]
    public async Task ORD_HIST_06_refused_changes_add_nothing()
    {
        var (buyer, id, _) = await PendingOrderAsync();
        var other = await RegisterCustomerAsync("binh@example.com");

        Assert.Equal(HttpStatusCode.Conflict, (await SetStatusAsync(id, "Shipping")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await SetStatusAsync(id, "Confirmed", buyer.Token)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await CancelAsync(id, other.Token)).StatusCode);

        Assert.Single((await ReadOrderAsync(id, buyer.Token)).StatusHistory);
    }

    [Fact]
    public async Task ORD_HIST_07_simultaneous_changes_add_one_entry()
    {
        var (buyer, id, _) = await PendingOrderAsync();
        await TokenAsync("admin"); // logged in once, before the two requests

        var responses = await Task.WhenAll(SetStatusAsync(id, "Confirmed"), SetStatusAsync(id, "Confirmed"));

        Assert.Equal([HttpStatusCode.OK, HttpStatusCode.Conflict], responses.Select(r => r.StatusCode).Order());
        Assert.Equal(["Pending", "Confirmed"], (await ReadOrderAsync(id, buyer.Token)).StatusHistory.Select(c => c.Status));
    }

    [Fact]
    public async Task ORD_HIST_08_no_change_without_its_entry()
    {
        var (_, id, productId) = await PendingOrderAsync();
        var admin = await TokenAsync("admin");

        await ExecuteAsync("""ALTER TABLE "OrderStatusChanges" RENAME TO "OrderStatusChangesAway" """);
        try
        {
            Assert.Equal(HttpStatusCode.InternalServerError, (await SetStatusAsync(id, "Cancelled", admin)).StatusCode);
        }
        finally
        {
            await ExecuteAsync("""ALTER TABLE "OrderStatusChangesAway" RENAME TO "OrderStatusChanges" """);
        }

        Assert.Equal("Pending", (await ReadOrderAsync(id, admin)).Status);
        Assert.Equal(3, await StockAsync(productId));
    }

    [Fact]
    public async Task ORD_HIST_09_a_refused_order_leaves_no_entry()
    {
        var product = await CreateAsync(("stock", 1));
        var buyer = await RegisterCustomerAsync();

        Assert.Equal(HttpStatusCode.Conflict, (await PostOrderAsync(OrderBody((product.Id, 2)), buyer.Token)).StatusCode);

        Assert.Equal(0, await ScalarAsync<long>("""SELECT count(*) FROM "OrderStatusChanges" """));
    }

    [Fact]
    public async Task ORD_HIST_10_old_orders_can_lack_steps()
    {
        var buyer = await RegisterCustomerAsync();
        var id = await InsertOrderAsync(buyer.Id, "Delivered", 1000);
        await ExecuteAsync(
            """INSERT INTO "OrderStatusChanges" ("OrderId", "Status", "ActorId", "ChangedAt") VALUES ($1, 'Pending', $2, $3)""", id, buyer.Id, DateTime.UtcNow);

        var order = await ReadOrderAsync(id, buyer.Token);

        Assert.Equal("Delivered", order.Status);
        Assert.Equal(["Pending"], order.StatusHistory.Select(c => c.Status));
    }

    [Fact]
    public async Task ORD_HIST_11_an_admin_buying_for_themselves_is_the_customer()
    {
        var admin = (await TokenAsync("admin"))!;
        var id = (await PlaceOrderAsync(admin, ((await CreateAsync()).Id, 1))).Id;

        var order = await ReadAsync(await CancelAsync(id, admin));

        Assert.Equal([("Pending", true, AdminName), ("Cancelled", true, AdminName)], order.StatusHistory.Select(c => (c.Status, c.ByCustomer, c.ChangedBy)));
    }
}
