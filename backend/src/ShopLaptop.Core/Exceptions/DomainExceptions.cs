using ShopLaptop.Core.Promotions;
using ShopLaptop.Core.Reviews;

namespace ShopLaptop.Core.Exceptions;

// Services throw these; the API's global handler maps them to ProblemDetails (404 / 409 / 400 / 401).
// The message becomes the ProblemDetails title, so keep it client-safe.
public abstract class DomainException(string message) : Exception(message);

public sealed class NotFoundException(string message) : DomainException(message);

public sealed class ConflictException(string message) : DomainException(message);

public sealed class UnauthorizedException(string message) : DomainException(message);

public sealed class ValidationException(IDictionary<string, string[]> errors)
    : DomainException("One or more validation errors occurred.")
{
    public IDictionary<string, string[]> Errors { get; } = errors;
}

// 409 "Prices have changed." with the current total in a total extension (docs/api/orders.md).
public sealed class PricesChangedException(decimal total) : DomainException("Prices have changed.")
{
    public decimal Total { get; } = total;
}

// 409 "Not enough stock." with the short products in a productIds extension (docs/api/orders.md).
public sealed class InsufficientStockException(IReadOnlyList<int> productIds) : DomainException("Not enough stock.")
{
    public IReadOnlyList<int> ProductIds { get; } = productIds;
}

// 409 with the ReviewBlock in a reasonCode extension (docs/api/reviews.md).
public sealed class ReviewNotAllowedException(ReviewBlock reasonCode)
    : DomainException("Only customers who received this product can review it.")
{
    public ReviewBlock ReasonCode { get; } = reasonCode;
}

// 409 with the PromotionBlock in a reasonCode extension, and minSubtotal for MinimumNotMet (docs/api/promotions.md).
public sealed class PromotionNotUsableException(PromotionBlock reasonCode, decimal? minSubtotal = null)
    : DomainException("This code cannot be used.")
{
    public PromotionBlock ReasonCode { get; } = reasonCode;
    public decimal? MinSubtotal { get; } = minSubtotal;
}

// 429 with a Retry-After header (docs/api/chat.md).
public sealed class ChatLimitException(TimeSpan retryAfter) : DomainException("You have reached today's chat limit.")
{
    public TimeSpan RetryAfter { get; } = retryAfter;
}

// 503: no API key, or the model failed or was too slow (docs/api/chat.md).
public sealed class ChatUnavailableException() : DomainException("The assistant is unavailable right now.");
