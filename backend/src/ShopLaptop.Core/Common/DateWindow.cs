namespace ShopLaptop.Core.Common;

// The startsAt / endsAt pair of sales and promotion codes.
public static class DateWindow
{
    /// <summary>Returns both dates in UTC. Adds errors.startsAt / errors.endsAt for a date without an offset or an end that is not after the start.</summary>
    public static (DateTime? StartsAt, DateTime? EndsAt) ToUtc(DateTime? start, DateTime? end, Dictionary<string, string[]> errors)
    {
        var startsAt = Utc(start, "startsAt");
        var endsAt = Utc(end, "endsAt");
        if (startsAt >= endsAt) errors["endsAt"] = ["The end must be after the start."];
        return (startsAt, endsAt);

        // JSON dates without an offset arrive as Unspecified: we cannot know which moment they mean.
        DateTime? Utc(DateTime? value, string field)
        {
            if (value?.Kind == DateTimeKind.Unspecified) errors[field] = [$"{field} must include an offset, e.g. Z or +07:00."];
            return value?.ToUniversalTime();
        }
    }
}
