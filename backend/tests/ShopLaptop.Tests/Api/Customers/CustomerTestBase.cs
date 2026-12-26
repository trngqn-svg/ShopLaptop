using System.Net;
using System.Net.Http.Json;
using ShopLaptop.Tests.Api.Reviews;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Customers;

// Shared helpers for docs/api/customers.md.
public abstract class CustomerTestBase(ApiFactory factory) : ReviewTestBase(factory)
{
    protected const string CustomersPath = "/api/customers";
    protected static readonly string[] Statuses = ["Pending", "Confirmed", "Shipping", "Delivered", "Cancelled"];
    protected static readonly string[] CustomerSummaryFields =
        ["id", "fullName", "email", "phoneNumber", "createdAt", "orderCount", "totalSpent", "lastOrderAt"];

    protected static readonly DateTime LastCounted = new(2026, 12, 4, 10, 0, 0, DateTimeKind.Utc);

    protected sealed record CustomerRow(
        string Id, string FullName, string Email, string? PhoneNumber, DateTime? CreatedAt, int OrderCount, decimal TotalSpent, DateTime? LastOrderAt);
    protected sealed record CustomerPage(List<CustomerRow> Items, int Page, int PageSize, int TotalCount);

    protected async Task<CustomerPage> ListCustomersAsync(string query = "")
        => await ReadAsync<CustomerPage>(await GetAsync(CustomersPath + query, "admin"));

    // One order per status with totals 1000 to 5000. The cancelled one is the newest, then the delivered one.
    protected async Task InsertOneOrderPerStatusAsync(string userId)
    {
        foreach (var (status, i) in Statuses.Select((s, i) => (s, i)))
            await InsertOrderAsync(userId, status, (i + 1) * 1000, LastCounted.AddDays(i - 3));
    }

    protected async Task SetPhoneAsync(Customer customer, string fullName, string phoneNumber)
        => Assert.Equal(HttpStatusCode.OK, (await SendAsync(HttpMethod.Put, "/api/profile", customer.Token, new { fullName, phoneNumber })).StatusCode);

    protected Task<int> SetCreatedAtAsync(string userId, DateTime? createdAt)
        => createdAt is null
            ? ExecuteAsync("""UPDATE "AspNetUsers" SET "CreatedAt" = NULL WHERE "Id" = $1""", userId)
            : ExecuteAsync("""UPDATE "AspNetUsers" SET "CreatedAt" = $2 WHERE "Id" = $1""", userId, createdAt);
}
