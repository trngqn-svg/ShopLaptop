namespace ShopLaptop.Core.Chat;

// docs/api/chat.md
public interface IChatService
{
    Task<ChatReplyDto> SendAsync(ChatRequest request, ChatCaller caller, CancellationToken ct);
}

// Who the daily limit counts: the account, or the IP address of a guest.
public sealed record ChatCaller(string? UserId, string? IpAddress);
