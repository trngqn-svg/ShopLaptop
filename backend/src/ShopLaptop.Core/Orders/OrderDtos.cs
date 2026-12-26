namespace ShopLaptop.Core.Orders;

// Shapes from docs/api/orders.md#schemas.
public sealed record OrderItemDto(int ProductId, string ProductName, decimal UnitPrice, int Quantity, decimal LineTotal);

// ChangedBy is filled for Admin callers only, so customers never learn the names of staff.
public sealed record OrderStatusChangeDto(OrderStatus Status, DateTime ChangedAt, bool ByCustomer, string? ChangedBy);

public sealed record OrderDto(
    int Id, string UserId, string CustomerEmail, OrderStatus Status, string ShippingName, string ShippingPhone,
    string ShippingAddress, decimal Subtotal, string? PromotionCode, decimal Discount, decimal Total, DateTime CreatedAt,
    IReadOnlyList<OrderItemDto> Items, IReadOnlyList<OrderStatusChangeDto> StatusHistory);

public sealed record OrderSummaryDto(
    int Id, string UserId, string CustomerEmail, OrderStatus Status, decimal Total, int ItemCount, DateTime CreatedAt);

// Nullable so the service, not model binding, reports missing fields. Prices sent by the client are not even bound;
// ExpectedTotal is only compared with the server's total, never charged.
public sealed class CreateOrderRequest
{
    public string? ShippingName { get; init; }
    public string? ShippingPhone { get; init; }
    public string? ShippingAddress { get; init; }
    public string? PromotionCode { get; init; }
    public decimal? ExpectedTotal { get; init; }
    public List<OrderLineRequest?>? Items { get; init; }
}

public sealed class OrderLineRequest
{
    public int? ProductId { get; init; }
    public int? Quantity { get; init; }
}

// A string, so an unknown value is errors.status rather than a JSON binding error.
public sealed class UpdateOrderStatusRequest
{
    public string? Status { get; init; }
}

public sealed record OrderQuery(int Page = 1, int PageSize = 20, string? Status = null, bool All = false, string? UserId = null);
