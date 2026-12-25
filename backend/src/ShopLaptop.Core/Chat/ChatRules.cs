using System.Text.RegularExpressions;
using ShopLaptop.Core.Exceptions;

namespace ShopLaptop.Core.Chat;

// Message rules from docs/api/chat.md.
public static partial class ChatRules
{
    public const int MaxMessages = 10;
    public const int MaxUserLength = 500;
    public const int MaxReplyLength = 4000;

    /// <summary>Checks the conversation and returns it trimmed, without email addresses and phone numbers.</summary>
    /// <exception cref="ValidationException">errors.messages</exception>
    public static List<ChatMessageDto> Clean(ChatRequest request)
    {
        var messages = request.Messages ?? [];
        if (messages.Count is < 1 or > MaxMessages) throw Invalid($"Send between 1 and {MaxMessages} messages.");

        var clean = new List<ChatMessageDto>();
        foreach (var message in messages)
        {
            var content = message?.Content?.Trim() ?? "";
            if (message?.Role is not ("user" or "assistant")) throw Invalid("role must be user or assistant.");
            var max = message.Role == "user" ? MaxUserLength : MaxReplyLength;
            if (content.Length < 1 || content.Length > max) throw Invalid($"A message from {message.Role} must have 1 to {max} characters.");
            clean.Add(new ChatMessageDto(message.Role, Redact(content)));
        }
        if (clean[^1].Role != "user") throw Invalid("The last message must be from user.");
        return clean;
    }

    private static string Redact(string text) => Phone().Replace(Email().Replace(text, "[removed]"), "[removed]");

    private static ValidationException Invalid(string message) => new(new Dictionary<string, string[]> { ["messages"] = [message] });

    [GeneratedRegex(@"[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+")]
    private static partial Regex Email();

    // 0 or +84, then 9 digits. Not after a digit or separator, so prices like 30.000.000 stay.
    [GeneratedRegex(@"(?<![\d.,])(\+84|0)([ .-]?\d){9}(?!\d)")]
    private static partial Regex Phone();
}
