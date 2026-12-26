using System.Net;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Customers;

// Acceptance criteria CUST-GET-* from docs/api/customers.md.
public class GetCustomerTests(ApiFactory factory) : CustomerTestBase(factory)
{
    private const string Avatar = "data:image/jpeg;base64,/9j/4AAQ";

    private async Task<JsonNode> CustomerAsync(string id)
    {
        var response = await GetAsync($"{CustomersPath}/{id}", "admin");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return JsonNode.Parse(await response.Content.ReadAsStringAsync())!;
    }

    private static int[] CountsOf(JsonNode customer)
    {
        AssertOnlyFields(customer["ordersByStatus"], Statuses);
        return [.. Statuses.Select(s => (int)customer["ordersByStatus"]![s]!)];
    }

    [Fact]
    public async Task CUST_GET_01_returns_profile_and_numbers()
    {
        var an = await RegisterCustomerAsync("an@example.com", "Nguyen Van An");
        await SetPhoneAsync(an, "Nguyen Van An", "0901234567");
        Assert.True((await SendAsync(HttpMethod.Put, "/api/profile/avatar", an.Token, new { image = Avatar })).IsSuccessStatusCode);
        await InsertOneOrderPerStatusAsync(an.Id);

        var customer = await CustomerAsync(an.Id);

        Assert.Equal((an.Id, "Nguyen Van An", "an@example.com", "0901234567", Avatar),
            ((string)customer["id"]!, (string)customer["fullName"]!, (string)customer["email"]!, (string)customer["phoneNumber"]!, (string)customer["avatar"]!));
        Assert.Equal((4, 4000m), ((int)customer["orderCount"]!, (decimal)customer["totalSpent"]!));
        Assert.Equal(LastCounted, DateTimeOffset.Parse((string)customer["lastOrderAt"]!).UtcDateTime);
        Assert.Equal([1, 1, 1, 1, 1], CountsOf(customer));
    }

    [Fact]
    public async Task CUST_GET_02_customer_without_orders()
    {
        var customer = await CustomerAsync((await RegisterCustomerAsync()).Id);

        Assert.Equal([0, 0, 0, 0, 0], CountsOf(customer));
        Assert.Equal((0, 0m), ((int)customer["orderCount"]!, (decimal)customer["totalSpent"]!));
        Assert.Null(customer["lastOrderAt"]);
        Assert.Null(customer["avatar"]);
    }

    [Fact]
    public async Task CUST_GET_03_counts_only_own_orders()
    {
        var an = await RegisterCustomerAsync("an@example.com");
        await InsertOneOrderPerStatusAsync((await RegisterCustomerAsync("binh@example.com")).Id);

        var customer = await CustomerAsync(an.Id);

        Assert.Equal([0, 0, 0, 0, 0], CountsOf(customer));
    }

    [Fact]
    public async Task CUST_GET_04_exposes_nothing_else()
        => AssertOnlyFields(await CustomerAsync((await RegisterCustomerAsync()).Id), [.. CustomerSummaryFields, "avatar", "ordersByStatus"]);

    [Fact]
    public async Task CUST_GET_05_unknown_ids_and_admins_return_404()
    {
        await CustomerAsync((await RegisterCustomerAsync()).Id); // the route exists
        var adminId = await ScalarAsync<string>("""SELECT "Id" FROM "AspNetUsers" WHERE "Email" = 'admin@test.local' """);
        Assert.NotNull(adminId);

        foreach (var id in new[] { "unknown", adminId })
        {
            var response = await GetAsync($"{CustomersPath}/{id}", "admin");
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
            Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        }
    }

    [Fact]
    public async Task CUST_GET_06_admins_only()
    {
        var an = await RegisterCustomerAsync();

        Assert.Equal(HttpStatusCode.Unauthorized, (await GetAsync($"{CustomersPath}/{an.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await GetAsync($"{CustomersPath}/{an.Id}", an.Token)).StatusCode);
    }
}
