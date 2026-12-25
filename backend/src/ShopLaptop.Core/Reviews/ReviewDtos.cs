using System.Text.Json.Serialization;

namespace ShopLaptop.Core.Reviews;

// Shapes from docs/api/reviews.md#schemas.
public sealed record ReviewDto(
    int Id, int ProductId, string AuthorName, int Rating, string? Comment, bool IsVerifiedPurchase, bool IsEdited,
    DateTime CreatedAt, DateTime UpdatedAt);

// For the author and Admins only.
public sealed record ModeratedReviewDto(
    int Id, int ProductId, string AuthorName, int Rating, string? Comment, bool IsVerifiedPurchase, bool IsEdited,
    DateTime CreatedAt, DateTime UpdatedAt,
    bool IsHidden, string? HiddenReason, DateTime? RecheckRequestedAt, string ProductName, string ProductSlug);

public sealed record ReviewListDto(
    IReadOnlyList<ReviewDto> Items, int Page, int PageSize, int TotalCount,
    decimal? AverageRating, int ReviewCount, IReadOnlyDictionary<int, int> RatingDistribution);

[JsonConverter(typeof(JsonStringEnumConverter<MyReviewStatus>))]
public enum MyReviewStatus { CanReview, Reviewed, NotEligible }

[JsonConverter(typeof(JsonStringEnumConverter<ReviewBlock>))]
public enum ReviewBlock { OrderNotDelivered, OrderCancelled, NotPurchased }

public sealed record MyReviewDto(MyReviewStatus Status, ReviewBlock? ReasonCode, ModeratedReviewDto? Review);

public sealed record ModerationEntryDto(int Id, ModerationAction Action, string? Reason, string ActorName, DateTime CreatedAt);

// Nullable so the service, not model binding, reports missing fields.
public sealed class SaveReviewRequest
{
    public int? Rating { get; init; }
    public string? Comment { get; init; }
}

public sealed class SetReviewVisibilityRequest
{
    public bool? IsHidden { get; init; }
    public string? Reason { get; init; }
}

public sealed record ReviewQuery(int Page, int PageSize, int[] Rating, string? Sort);

public sealed record AllReviewsQuery(int Page, int PageSize, int? ProductId, bool? IsHidden, bool RecheckRequested);
