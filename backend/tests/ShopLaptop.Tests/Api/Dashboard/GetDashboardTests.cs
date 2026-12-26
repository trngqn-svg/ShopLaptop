using System.Net;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Api.Reviews;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Dashboard;

// Acceptance criteria DASH-GET-* from docs/api/dashboard.md.
// Orders are written straight to the DB, because the API always places them now.
public class GetDashboardTests(ApiFactory factory) : ReviewTestBase(factory)
{
    private static readonly string[] Statuses = ["Pending", "Confirmed", "Shipping", "Delivered", "Cancelled"];

    private sealed record StockItem(int ProductId, string Name, string Sku, string? ThumbnailUrl, int Stock);
    private sealed record Attention(int PendingOrders, int RecheckRequests, int LowStock, int OutOfStock, List<StockItem> LowestStock);
    private sealed record Day(DateOnly Date, decimal Revenue, int OrderCount);
    private sealed record TopProduct(int ProductId, string Name, string? ThumbnailUrl, int UnitsSold);
    private sealed record Sales(
        DateOnly From, DateOnly To, decimal Revenue, decimal ExpectedRevenue, Dictionary<string, int> OrdersByStatus,
        List<Day> Daily, List<TopProduct> TopProducts);
    private sealed record Board(Attention Attention, Sales Sales);

    private string? _buyerId;

    private static DateOnly VietnamToday => DateOnly.FromDateTime(DateTime.UtcNow.AddHours(7));

    // 00:00 in Vietnam, as UTC.
    private static DateTime StartOf(DateOnly day) => DateTime.SpecifyKind(day.ToDateTime(TimeOnly.MinValue).AddHours(-7), DateTimeKind.Utc);

    private async Task<Board> DashboardAsync(string query = "") => await ReadAsync<Board>(await GetAsync("/api/dashboard" + query, "admin"));

    private async Task InsertOrderAsync(string status, decimal total, DateTime? placedAt = null, params (int ProductId, int Quantity)[] lines)
    {
        _buyerId ??= (await RegisterCustomerAsync("buyer@example.com")).Id;
        var id = await ScalarAsync<int>(
            """
            INSERT INTO "Orders" ("UserId", "Status", "ShippingName", "ShippingPhone", "ShippingAddress", "Total", "CreatedAt")
            VALUES ($1, $2, 'An', '0901234567', 'HCMC', $3, $4) RETURNING "Id"
            """, _buyerId, status, total, placedAt ?? DateTime.UtcNow);
        foreach (var (productId, quantity) in lines)
            await ExecuteAsync(
                """INSERT INTO "OrderItems" ("OrderId", "ProductId", "ProductName", "UnitPrice", "Quantity") VALUES ($1, $2, 'Name then', 1000, $3)""",
                id, productId, quantity);
    }

    [Fact]
    public async Task DASH_GET_01_empty_shop()
    {
        var response = await GetAsync("/api/dashboard", "admin");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = JsonNode.Parse(await response.Content.ReadAsStringAsync())!;
        AssertOnlyFields(json, ["attention", "sales"]);
        AssertOnlyFields(json["attention"], ["pendingOrders", "recheckRequests", "lowStock", "outOfStock", "lowestStock"]);
        AssertOnlyFields(json["sales"], ["from", "to", "revenue", "expectedRevenue", "ordersByStatus", "daily", "topProducts"]);
        AssertOnlyFields(json["sales"]!["daily"]![0], ["date", "revenue", "orderCount"]);

        var (attention, sales) = await DashboardAsync();
        Assert.Equal((0, 0, 0, 0), (attention.PendingOrders, attention.RecheckRequests, attention.LowStock, attention.OutOfStock));
        Assert.Empty(attention.LowestStock);
        Assert.Equal((0m, 0m), (sales.Revenue, sales.ExpectedRevenue));
        Assert.Equal(Statuses.Order(), sales.OrdersByStatus.Keys.Order());
        Assert.All(sales.OrdersByStatus.Values, count => Assert.Equal(0, count));
        Assert.Equal(30, sales.Daily.Count);
        Assert.All(sales.Daily, d => Assert.Equal((0m, 0), (d.Revenue, d.OrderCount)));
        Assert.Empty(sales.TopProducts);
    }

    [Fact]
    public async Task DASH_GET_02_each_number_counts_its_own_statuses()
    {
        foreach (var (status, i) in Statuses.Select((s, i) => (s, i))) await InsertOrderAsync(status, (i + 1) * 1000);

        var sales = (await DashboardAsync()).Sales;

        Assert.Equal(4000, sales.Revenue);
        Assert.Equal(6000, sales.ExpectedRevenue);
        Assert.All(Statuses, s => Assert.Equal(1, sales.OrdersByStatus[s]));
        Assert.Equal((4000m, 4), (sales.Daily[^1].Revenue, sales.Daily[^1].OrderCount));
    }

    [Theory]
    [InlineData(7)]
    [InlineData(30)]
    [InlineData(90)]
    public async Task DASH_GET_03_one_entry_per_day_up_to_today(int days)
    {
        var sales = (await DashboardAsync($"?days={days}")).Sales;

        var today = VietnamToday;
        Assert.Equal(Enumerable.Range(0, days).Select(i => today.AddDays(i - days + 1)), sales.Daily.Select(d => d.Date));
        Assert.Equal((sales.Daily[0].Date, today), (sales.From, sales.To));
    }

    [Fact]
    public async Task DASH_GET_04_days_start_at_midnight_in_vietnam()
    {
        var firstDay = VietnamToday.AddDays(-6);
        await InsertOrderAsync("Delivered", 1000, StartOf(firstDay));
        await InsertOrderAsync("Delivered", 200, StartOf(firstDay).AddSeconds(-1));

        var week = (await DashboardAsync("?days=7")).Sales;
        var month = (await DashboardAsync("?days=30")).Sales;

        Assert.Equal(1000, week.Revenue);
        Assert.Equal((firstDay, 1000m, 1), (week.Daily[0].Date, week.Daily[0].Revenue, week.Daily[0].OrderCount));
        Assert.Equal(1200, month.Revenue);
        Assert.Equal(1000, month.Daily.Single(d => d.Date == firstDay).Revenue);
        Assert.Equal(200, month.Daily.Single(d => d.Date == firstDay.AddDays(-1)).Revenue);
    }

    [Fact]
    public async Task DASH_GET_05_revenue_uses_the_price_at_order_time()
    {
        var body = await BodyAsync(("price", 2000m));
        var response = await PostAsync(body);
        var p1 = await ReadAsync<Product>(response, HttpStatusCode.Created);
        await DeliverAsync(await RegisterCustomerAsync(), p1.Id);
        body["price"] = 3000m;
        (await PutAsync(p1.Id, body)).EnsureSuccessStatusCode();

        Assert.Equal(2000, (await DashboardAsync()).Sales.Revenue);
    }

    [Fact]
    public async Task DASH_GET_06_best_sellers_leave_out_cancelled_and_old_orders()
    {
        var body = await BodyAsync();
        var p1 = await ReadAsync<Product>(await PostAsync(body), HttpStatusCode.Created);
        var (p2, p3, p4) = (await CreateAsync(), await CreateAsync(), await CreateAsync());
        await InsertOrderAsync("Pending", 1000, null, (p1.Id, 2));
        await InsertOrderAsync("Delivered", 1000, null, (p1.Id, 1), (p2.Id, 5));
        await InsertOrderAsync("Cancelled", 1000, null, (p3.Id, 9));
        await InsertOrderAsync("Delivered", 1000, DateTime.UtcNow.AddDays(-40), (p4.Id, 9));
        body["name"] = "New name";
        (await PutAsync(p1.Id, body)).EnsureSuccessStatusCode();

        var top = (await DashboardAsync()).Sales.TopProducts;

        Assert.Equal([(p2.Id, 5), (p1.Id, 3)], top.Select(p => (p.ProductId, p.UnitsSold)));
        Assert.Equal("New name", top[1].Name);
        Assert.Equal("https://cdn.example.com/a.jpg", top[1].ThumbnailUrl);
    }

    [Fact]
    public async Task DASH_GET_07_best_sellers_are_five_with_ties_by_id()
    {
        var ids = new List<int>();
        for (var i = 0; i < 6; i++) ids.Add((await CreateAsync()).Id);
        foreach (var id in Enumerable.Reverse(ids)) await InsertOrderAsync("Pending", 1000, null, (id, 1));

        Assert.Equal(ids.Order().Take(5), (await DashboardAsync()).Sales.TopProducts.Select(p => p.ProductId));
    }

    [Fact]
    public async Task DASH_GET_08_stock_groups_include_hidden_products()
    {
        foreach (var stock in new[] { 5, 0, 6, 1 }) await CreateAsync(("stock", stock));
        await CreateAsync(("stock", 3), ("isActive", false));

        var attention = (await DashboardAsync()).Attention;

        Assert.Equal((3, 1), (attention.LowStock, attention.OutOfStock));
        Assert.Equal([0, 1, 3, 5], attention.LowestStock.Select(p => p.Stock));
        Assert.All(attention.LowestStock, p => Assert.StartsWith("SKU-", p.Sku));
    }

    [Fact]
    public async Task DASH_GET_09_pending_orders_count_whatever_their_date()
    {
        await InsertOrderAsync("Pending", 1000, DateTime.UtcNow.AddDays(-100));

        var (attention, sales) = await DashboardAsync("?days=7");

        Assert.Equal(1, attention.PendingOrders);
        Assert.Equal(0, sales.OrdersByStatus["Pending"]);
        Assert.Equal(0, sales.ExpectedRevenue);
    }

    [Fact]
    public async Task DASH_GET_10_counts_open_recheck_requests()
    {
        var p1 = await CreateAsync(("stock", 50));
        await ReviewByAsync("Ann", p1.Id, 5);
        var (_, hidden) = await ReviewByAsync("Bob", p1.Id, 1);
        var (cat, waiting) = await ReviewByAsync("Cat", p1.Id, 1);
        var (dan, deleted) = await ReviewByAsync("Dan", p1.Id, 1);
        foreach (var review in new[] { hidden, waiting, deleted }) await HideAsync(review.Id);
        foreach (var author in new[] { cat, dan }) (await PostRecheckAsync(p1.Id, author.Token)).EnsureSuccessStatusCode();
        await DeleteOwnAsync(dan, p1.Id);

        Assert.Equal(1, (await DashboardAsync()).Attention.RecheckRequests);
    }

    [Theory]
    [InlineData("0")]
    [InlineData("31")]
    [InlineData("abc")]
    public async Task DASH_GET_11_unknown_range_returns_400(string days)
        => await RegisterTests.AssertValidationErrorAsync(await GetAsync($"/api/dashboard?days={days}", "admin"), "days");

    [Fact]
    public async Task DASH_GET_12_requires_admin()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await GetAsync("/api/dashboard")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await GetAsync("/api/dashboard", "customer")).StatusCode);
    }
}
