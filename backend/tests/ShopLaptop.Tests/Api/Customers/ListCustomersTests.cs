using System.Net;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Customers;

// Acceptance criteria CUST-LIST-* from docs/api/customers.md.
public class ListCustomersTests(ApiFactory factory) : CustomerTestBase(factory)
{
    [Fact]
    public async Task CUST_LIST_01_new_customer()
    {
        var an = await RegisterCustomerAsync("an@example.com", "Nguyen Van An");

        var response = await GetAsync(CustomersPath, "admin");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        AssertOnlyFields(JsonNode.Parse(await response.Content.ReadAsStringAsync())!["items"]![0], CustomerSummaryFields);
        var row = Assert.Single((await ListCustomersAsync()).Items);
        Assert.Equal((an.Id, "Nguyen Van An", "an@example.com"), (row.Id, row.FullName, row.Email));
        Assert.Equal((0, 0m), (row.OrderCount, row.TotalSpent));
        Assert.Null(row.PhoneNumber);
        Assert.Null(row.LastOrderAt);
        Assert.InRange(row.CreatedAt!.Value.ToUniversalTime(), DateTime.UtcNow.AddMinutes(-1), DateTime.UtcNow.AddMinutes(1));
    }

    [Fact]
    public async Task CUST_LIST_02_each_number_counts_its_own_statuses()
    {
        await InsertOneOrderPerStatusAsync((await RegisterCustomerAsync()).Id);

        var row = Assert.Single((await ListCustomersAsync()).Items);

        Assert.Equal((4, 4000m, LastCounted), (row.OrderCount, row.TotalSpent, row.LastOrderAt!.Value.ToUniversalTime()));
    }

    [Fact]
    public async Task CUST_LIST_03_leaves_admins_out()
    {
        var an = await RegisterCustomerAsync();
        await TokenAsync("admin");
        var adminId = await ScalarAsync<string>("""SELECT "Id" FROM "AspNetUsers" WHERE "Email" = 'admin@test.local' """);
        await InsertOrderAsync(adminId!, "Delivered", 1000);

        var page = await ListCustomersAsync();

        Assert.Equal([an.Id], page.Items.Select(c => c.Id));
        Assert.Equal(1, page.TotalCount);
    }

    [Fact]
    public async Task CUST_LIST_04_searches_name_email_and_phone()
    {
        var an = await RegisterCustomerAsync("an@example.com", "Nguyen Van An");
        await SetPhoneAsync(an, "Nguyen Van An", "0901234567");
        var binh = await RegisterCustomerAsync("binh_1@example.com", "Tran Binh");

        async Task<string[]> FindAsync(string q) => [.. (await ListCustomersAsync($"?sort=name_asc&q={Uri.EscapeDataString(q)}")).Items.Select(c => c.Id)];

        Assert.Equal([an.Id], await FindAsync("VAN AN"));
        Assert.Equal([binh.Id], await FindAsync("BINH_1@"));
        Assert.Equal([an.Id], await FindAsync("090 123-4"));
        Assert.Empty(await FindAsync("%"));
        Assert.Equal([an.Id, binh.Id], await FindAsync("  "));
    }

    [Fact]
    public async Task CUST_LIST_05_filters_by_having_orders()
    {
        var a = await RegisterCustomerAsync("a@example.com");
        var b = await RegisterCustomerAsync("b@example.com");
        var c = await RegisterCustomerAsync("c@example.com");
        await InsertOrderAsync(a.Id, "Pending", 1000);
        await InsertOrderAsync(b.Id, "Cancelled", 1000);

        var with = await ListCustomersAsync("?hasOrders=true");
        var without = await ListCustomersAsync("?hasOrders=false");

        Assert.Equal([a.Id], with.Items.Select(x => x.Id));
        Assert.Equal(new[] { b.Id, c.Id }.Order(), without.Items.Select(x => x.Id).Order());
        Assert.Equal((1, 2), (with.TotalCount, without.TotalCount));
    }

    [Fact]
    public async Task CUST_LIST_06_sorts()
    {
        var an = await RegisterCustomerAsync("1@example.com", "an");
        var binh = await RegisterCustomerAsync("2@example.com", "Binh");
        var chi = await RegisterCustomerAsync("3@example.com", "Chi");
        await SetCreatedAtAsync(an.Id, LastCounted);
        await SetCreatedAtAsync(binh.Id, null);
        await SetCreatedAtAsync(chi.Id, LastCounted.AddDays(1));
        for (var i = 0; i < 3; i++) await InsertOrderAsync(an.Id, "Pending", 9000);
        await InsertOrderAsync(binh.Id, "Delivered", 1000);
        await InsertOrderAsync(binh.Id, "Pending", 1000);
        await InsertOrderAsync(chi.Id, "Delivered", 5000);

        async Task<string[]> NamesAsync(string query) => [.. (await ListCustomersAsync(query)).Items.Select(c => c.FullName)];

        Assert.Equal(["Chi", "an", "Binh"], await NamesAsync(""));
        Assert.Equal(["Chi", "an", "Binh"], await NamesAsync("?sort=newest"));
        Assert.Equal(["an", "Binh", "Chi"], await NamesAsync("?sort=name_asc"));
        Assert.Equal(["an", "Binh", "Chi"], await NamesAsync("?sort=orders_desc"));
        Assert.Equal(["Chi", "Binh", "an"], await NamesAsync("?sort=spent_desc"));
    }

    [Fact]
    public async Task CUST_LIST_07_pages_never_overlap()
    {
        for (var i = 0; i < 3; i++) await SetCreatedAtAsync((await RegisterCustomerAsync($"{i}@example.com")).Id, LastCounted);

        var first = await ListCustomersAsync("?pageSize=2");
        var second = await ListCustomersAsync("?pageSize=2&page=2");

        Assert.Equal((2, 1, 3, 3), (first.Items.Count, second.Items.Count, first.TotalCount, second.TotalCount));
        Assert.Equal(3, first.Items.Concat(second.Items).Select(c => c.Id).Distinct().Count());
    }

    [Fact]
    public async Task CUST_LIST_08_invalid_parameters_return_400()
    {
        foreach (var (query, field) in new[] { ("page=0", "page"), ("pageSize=101", "pageSize"), ("sort=age", "sort"), ("q=" + new string('x', 101), "q") })
            await RegisterTests.AssertValidationErrorAsync(await GetAsync($"{CustomersPath}?{query}", "admin"), field);
    }

    [Fact]
    public async Task CUST_LIST_09_admins_only()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await GetAsync(CustomersPath)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await GetAsync(CustomersPath, "customer")).StatusCode);
    }
}
