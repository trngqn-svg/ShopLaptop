using ShopLaptop.Core.Orders;

namespace ShopLaptop.Core.Promotions;

// Shapes from docs/api/promotions.md#schemas.
public sealed record PromotionDto(
    int Id, string Code, PromotionType Type, decimal Value, decimal? MaxDiscount, decimal? MinSubtotal,
    DateTime? StartsAt, DateTime? EndsAt, int? UsageLimit, int UsedCount, bool IsActive, PromotionStatus Status, DateTime CreatedAt);

// Nullable so the service, not model binding, reports missing fields. Type is a string for the same reason.
public class UpdatePromotionRequest
{
    public string? Type { get; init; }
    public decimal? Value { get; init; }
    public decimal? MaxDiscount { get; init; }
    public decimal? MinSubtotal { get; init; }
    public DateTime? StartsAt { get; init; }
    public DateTime? EndsAt { get; init; }
    public int? UsageLimit { get; init; }
    public bool? IsActive { get; init; }
}

public sealed class CreatePromotionRequest : UpdatePromotionRequest
{
    public string? Code { get; init; }
}

public sealed class PreviewPromotionRequest
{
    public string? Code { get; init; }
    public List<OrderLineRequest?>? Items { get; init; }
}

public sealed record PromotionPreviewDto(string Code, decimal Subtotal, decimal Discount, decimal Total);

public sealed record PromotionQuery(int Page = 1, int PageSize = 20, string? Q = null, string? Status = null);
