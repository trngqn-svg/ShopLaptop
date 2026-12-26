using System.Text.RegularExpressions;
using ShopLaptop.Core.Exceptions;

namespace ShopLaptop.Core.Chat;

// Message rules from docs/api/chat.md.
public static partial class ChatRules
{
    public const int MaxMessages = 10;
    public const int MaxUserLength = 500;
    public const int MaxReplyLength = 4000;
    public const int MaxRecordedLength = 50;
    public const int MaxRecordedValues = 10;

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

    /// <summary>What is kept of a search: its filters, cleaned, and never its words.</summary>
    public static ChatSearch ToRecord(ProductSearch search, int resultCount) => new()
    {
        Brands = Recorded(search.Brand),
        Categories = Recorded(search.Category),
        Cpu = Recorded([search.Cpu]).FirstOrDefault(),
        Gpus = Recorded(search.Gpu),
        RamGb = [.. (search.RamGb ?? []).Take(MaxRecordedValues)],
        StorageGb = [.. (search.StorageGb ?? []).Take(MaxRecordedValues)],
        MinPrice = search.MinPrice,
        MaxPrice = search.MaxPrice,
        OnSale = search.OnSale,
        HasText = !string.IsNullOrWhiteSpace(search.Q),
        ResultCount = resultCount,
    };

    // Redacts before cutting: half an email address would no longer be recognised.
    private static string[] Recorded(string?[]? values) =>
        [.. (values ?? []).Where(v => !string.IsNullOrWhiteSpace(v)).Select(v => Redact(v!.Trim()))
            .Select(v => v.Length > MaxRecordedLength ? v[..MaxRecordedLength] : v).Take(MaxRecordedValues)];

    private static string Redact(string text) => Phone().Replace(Email().Replace(text, "[removed]"), "[removed]");

    private static ValidationException Invalid(string message) => new(new Dictionary<string, string[]> { ["messages"] = [message] });

    [GeneratedRegex(@"[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+")]
    private static partial Regex Email();

    // 0 or +84, then 9 digits. Not after a digit or separator, so prices like 30.000.000 stay.
    [GeneratedRegex(@"(?<![\d.,])(\+84|0)([ .-]?\d){9}(?!\d)")]
    private static partial Regex Phone();
}
