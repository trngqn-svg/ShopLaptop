using ShopLaptop.Core.Common;
using ShopLaptop.Core.Exceptions;
using ShopLaptop.Core.Orders;

namespace ShopLaptop.Core.Reviews;

// Rules from docs/api/reviews.md#shared-behaviour.
public static class ReviewRules
{
    public const int MinRating = 1;
    public const int MaxRating = 5;
    public const int MaxCommentLength = 1000;
    public const int MaxReasonLength = 500;
    public static readonly string[] Sorts = ["newest", "oldest", "rating_desc", "rating_asc"];

    /// <summary>Why the user may not review, from the statuses of their orders with the product. Null = they may.</summary>
    public static ReviewBlock? BlockFor(IReadOnlyCollection<OrderStatus> orders)
        => orders.Contains(OrderStatus.Delivered) ? null
            : orders.Count == 0 ? ReviewBlock.NotPurchased
            : orders.All(s => s == OrderStatus.Cancelled) ? ReviewBlock.OrderCancelled
            : ReviewBlock.OrderNotDelivered;

    public static decimal? RoundAverage(decimal? average)
        => average is { } a ? Math.Round(a, 1, MidpointRounding.AwayFromZero) : null;

    /// <exception cref="ValidationException">errors.rating, comment</exception>
    public static (int Rating, string? Comment) Valid(SaveReviewRequest r)
    {
        var errors = new Dictionary<string, string[]>();
        if (r.Rating is not (>= MinRating and <= MaxRating)) errors["rating"] = [$"Rating must be {MinRating}-{MaxRating} stars."];
        var comment = Clean(r.Comment);
        if (comment?.Length > MaxCommentLength) errors["comment"] = [$"Comment must be at most {MaxCommentLength} characters."];
        if (errors.Count > 0) throw new ValidationException(errors);
        return (r.Rating!.Value, comment);
    }

    /// <exception cref="ValidationException">errors.isHidden, reason</exception>
    public static (bool IsHidden, string? Reason) Valid(SetReviewVisibilityRequest r)
    {
        var errors = new Dictionary<string, string[]>();
        if (r.IsHidden is null) errors["isHidden"] = ["isHidden is required."];
        var reason = Clean(r.Reason);
        if (r.IsHidden == true && reason is null) errors["reason"] = ["A reason is required to hide a review."];
        if (reason?.Length > MaxReasonLength) errors["reason"] = [$"Reason must be at most {MaxReasonLength} characters."];
        if (errors.Count > 0) throw new ValidationException(errors);
        return (r.IsHidden!.Value, reason);
    }

    /// <exception cref="ValidationException">errors.page, pageSize, rating, sort</exception>
    public static void EnsureValid(ReviewQuery q)
    {
        new PageQuery(q.Page, q.PageSize).EnsureValid();
        var errors = new Dictionary<string, string[]>();
        if (q.Rating.Any(r => r is < MinRating or > MaxRating)) errors["rating"] = [$"Each rating must be {MinRating}-{MaxRating}."];
        if (q.Sort is not null && !Sorts.Contains(q.Sort)) errors["sort"] = [$"sort must be one of: {string.Join(", ", Sorts)}."];
        if (errors.Count > 0) throw new ValidationException(errors);
    }

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
