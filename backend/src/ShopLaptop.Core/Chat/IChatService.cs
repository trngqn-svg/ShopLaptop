namespace ShopLaptop.Core.Chat;

// docs/api/chat.md
public interface IChatService
{
    Task<ChatReplyDto> SendAsync(ChatRequest request, ChatCaller caller, CancellationToken ct);

    /// <exception cref="Exceptions.NotFoundException">no such answer, or it did not suggest this product</exception>
    Task RecordClickAsync(Guid answerId, int productId, CancellationToken ct);
}

// The daily limit counts the account, or the IP address of a guest. Answers to an Admin are not recorded.
public sealed record ChatCaller(string? UserId, string? IpAddress, bool IsAdmin);
