using ShopLaptop.Core.Orders;

namespace ShopLaptop.Core.Customers;

// Shapes from docs/api/customers.md#schemas.
public sealed record CustomerSummaryDto(
    string Id, string FullName, string Email, string? PhoneNumber, DateTime? CreatedAt,
    int OrderCount, decimal TotalSpent, DateTime? LastOrderAt);

public sealed record CustomerDto(
    string Id, string FullName, string Email, string? PhoneNumber, DateTime? CreatedAt,
    int OrderCount, decimal TotalSpent, DateTime? LastOrderAt,
    string? Avatar, IReadOnlyDictionary<OrderStatus, int> OrdersByStatus);

public sealed record CustomerQuery(int Page = 1, int PageSize = 20, string? Q = null, bool? HasOrders = null, string? Sort = null);
