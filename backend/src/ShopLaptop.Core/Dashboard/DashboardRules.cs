using ShopLaptop.Core.Exceptions;
using ShopLaptop.Core.Orders;

namespace ShopLaptop.Core.Dashboard;

// Rules from docs/api/dashboard.md#shared-behaviour.
public static class DashboardRules
{
    public const int LowStock = 5; // the same number as frontend/src/lib/stock.ts
    public const int ListLength = 5;
    public const int VietnamUtcOffsetHours = 7; // Vietnam has no daylight saving time

    private static readonly int[] Ranges = [7, 30, 90];

    // Orders of one status placed on one Vietnam day.
    public sealed record DayTotal(DateOnly Day, OrderStatus Status, int Count, decimal Total);

    /// <exception cref="ValidationException">errors.days when not 7, 30 or 90</exception>
    public static void EnsureValidDays(int days)
    {
        if (!Ranges.Contains(days))
            throw new ValidationException(new Dictionary<string, string[]> { ["days"] = [$"days must be one of: {string.Join(", ", Ranges)}."] });
    }

    public static DateOnly VietnamDay(DateTime utc) => DateOnly.FromDateTime(utc.AddHours(VietnamUtcOffsetHours));

    public static DateTime StartOfDayUtc(DateOnly vietnamDay)
        => vietnamDay.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc).AddHours(-VietnamUtcOffsetHours);

    public static SalesDto Summarize(DateOnly from, DateOnly to, IReadOnlyList<DayTotal> totals, IReadOnlyList<TopProductDto> topProducts)
    {
        var byDay = totals.ToLookup(t => t.Day);
        var daily = new List<DailySalesDto>();
        for (var day = from; day <= to; day = day.AddDays(1))
            daily.Add(new DailySalesDto(day, Revenue(byDay[day]), byDay[day].Where(t => t.Status != OrderStatus.Cancelled).Sum(t => t.Count)));

        return new SalesDto(
            from, to, Revenue(totals),
            totals.Where(t => t.Status is OrderStatus.Pending or OrderStatus.Confirmed or OrderStatus.Shipping).Sum(t => t.Total),
            Enum.GetValues<OrderStatus>().ToDictionary(s => s, s => totals.Where(t => t.Status == s).Sum(t => t.Count)),
            daily, topProducts);
    }

    // Business rule 12: cash on delivery, so only delivered orders are money.
    private static decimal Revenue(IEnumerable<DayTotal> totals) => totals.Where(t => t.Status == OrderStatus.Delivered).Sum(t => t.Total);
}
