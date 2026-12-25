using Microsoft.Extensions.Options;
using ShopLaptop.Core.Chat;
using ShopLaptop.Core.Exceptions;

namespace ShopLaptop.Infrastructure.Chat;

// Counts messages per caller for 24 hours from the first one. Singleton.
// shortcut: counts live in this process, so a restart clears them; move them to the DB when the API runs on more than one server.
public sealed class ChatDailyLimit(IOptions<ChatOptions> options)
{
    private static readonly TimeSpan Window = TimeSpan.FromHours(24);
    private readonly Dictionary<string, (int Count, DateTime Ends)> _counts = [];

    /// <exception cref="ChatLimitException">the caller has used every message</exception>
    public void Take(ChatCaller caller)
    {
        var (key, limit) = caller.UserId is { } id
            ? ($"user:{id}", options.Value.UserDailyLimit)
            : ($"ip:{caller.IpAddress}", options.Value.GuestDailyLimit);
        var now = DateTime.UtcNow;
        lock (_counts)
        {
            foreach (var old in _counts.Where(c => c.Value.Ends <= now).Select(c => c.Key).ToList()) _counts.Remove(old);
            var (count, ends) = _counts.GetValueOrDefault(key, (0, now + Window));
            if (count >= limit) throw new ChatLimitException(ends - now);
            _counts[key] = (count + 1, ends);
        }
    }
}
