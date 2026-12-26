using ShopLaptop.Core.Catalog;

namespace ShopLaptop.Core.Chat;

// Shapes from docs/api/chat.md#schemas. Request fields are nullable so the service reports what is missing.
public sealed record ChatMessageDto(string? Role, string? Content);

public sealed class ChatRequest
{
    public List<ChatMessageDto?>? Messages { get; init; }
}

// AnswerId is null when the answer was not recorded. IsBasic = found by word matching, no AI used.
public sealed record ChatReplyDto(string Reply, IReadOnlyList<ProductSummaryDto> Products, Guid? AnswerId = null, bool IsBasic = false);
