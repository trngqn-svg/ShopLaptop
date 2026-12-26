using System.Globalization;
using ShopLaptop.Core.Chat;
using ShopLaptop.Core.Dashboard;

namespace ShopLaptop.Core.AiInsights;

// Rules from docs/api/ai-insights.md#shared-behaviour. Everything counts answers, not searches.
public static class AiInsightsRules
{
    public const int ListLength = 10;
    private static readonly decimal[] BudgetLimits = [15_000_000, 20_000_000, 30_000_000, 50_000_000];

    // The specs of one active product.
    public sealed record ProductSpecs(string Brand, string Category, string Cpu, string? Gpu, int RamGb, int StorageGb);

    public static IReadOnlyList<DailyAnswersDto> Daily(DateOnly from, DateOnly to, IReadOnlyList<ChatAnswer> answers)
    {
        var perDay = answers.CountBy(a => DashboardRules.VietnamDay(a.CreatedAt)).ToDictionary();
        return [.. Enumerable.Range(0, to.DayNumber - from.DayNumber + 1).Select(from.AddDays)
            .Select(day => new DailyAnswersDto(day, perDay.GetValueOrDefault(day)))];
    }

    public static bool FoundNothing(ChatAnswer answer) => answer.Searches.Count > 0 && answer.Searches.All(s => s.ResultCount == 0);

    public static DemandDto Demand(IReadOnlyList<ChatAnswer> answers, IReadOnlyList<ProductSpecs> shop) => new(
        Texts(answers, s => s.Brands, v => shop.Any(p => Same(p.Brand, v))),
        Texts(answers, s => s.Categories, v => shop.Any(p => Same(p.Category, v))),
        Texts(answers, s => s.Cpu is null ? [] : [s.Cpu], v => shop.Any(p => Contains(p.Cpu, v))),
        Texts(answers, s => s.Gpus, v => shop.Any(p => Contains(p.Gpu, v) || GpuName.Comparer.Equals(p.Gpu ?? "", v)), GpuName.Comparer, GpuName.HasSeries),
        Numbers(answers, s => s.RamGb, v => shop.Any(p => p.RamGb == v)),
        Numbers(answers, s => s.StorageGb, v => shop.Any(p => p.StorageGb == v)));

    /// <summary>The brackets, and how many answers searched without a maximum price.</summary>
    public static (IReadOnlyList<BudgetDto> Budgets, int NoBudget) Budgets(IReadOnlyList<ChatAnswer> answers)
    {
        // The first maximum price: later searches are often looser because the first one found nothing.
        var maxPrices = answers.Where(a => a.Searches.Count > 0)
            .Select(a => a.Searches.Select(s => s.MaxPrice).FirstOrDefault(price => price is not null)).ToList();
        var perLimit = maxPrices.OfType<decimal>().Select(price => Array.FindIndex(BudgetLimits, limit => price <= limit)).ToList();
        return (
            [.. BudgetLimits.Select((limit, i) => new BudgetDto(limit, perLimit.Count(x => x == i))), new BudgetDto(null, perLimit.Count(x => x == -1))],
            maxPrices.Count(price => price is null));
    }

    public static IReadOnlyList<MissedSearchDto> LatestMisses(IReadOnlyList<ChatAnswer> answers) =>
        [.. answers.SelectMany(a => a.Searches.Where(s => s.ResultCount == 0).Select(s => (a.CreatedAt, Search: s)))
            .OrderByDescending(x => x.CreatedAt).ThenByDescending(x => x.Search.Id)
            .Take(ListLength)
            .Select(x => new MissedSearchDto(
                DashboardRules.VietnamDay(x.CreatedAt), x.Search.Brands, x.Search.Categories, x.Search.Cpu, x.Search.Gpus,
                x.Search.RamGb, x.Search.StorageGb, x.Search.MinPrice, x.Search.MaxPrice, x.Search.OnSale, x.Search.HasText))];

    private static IReadOnlyList<DemandValueDto> Texts(
        IReadOnlyList<ChatAnswer> answers, Func<ChatSearch, string[]> values, Func<string, bool> inShop,
        IEqualityComparer<string>? comparer = null, Func<string, bool>? preferred = null) =>
        [.. Count(answers, values, comparer ?? StringComparer.OrdinalIgnoreCase)
            .Select(g => (Spelling: MostUsed(preferred is not null && g.Values.Any(preferred) ? [.. g.Values.Where(preferred)] : g.Values), g.Answers, g.NoMatch))
            .OrderByDescending(v => v.Answers).ThenBy(v => v.Spelling, StringComparer.OrdinalIgnoreCase)
            .Take(ListLength)
            .Select(v => new DemandValueDto(v.Spelling, v.Answers, v.NoMatch, inShop(v.Spelling)))];

    private static IReadOnlyList<DemandValueDto> Numbers(
        IReadOnlyList<ChatAnswer> answers, Func<ChatSearch, int[]> values, Func<int, bool> inShop) =>
        [.. Count(answers, values, EqualityComparer<int>.Default)
            .Select(g => (Number: g.Values[0], g.Answers, g.NoMatch))
            .OrderByDescending(v => v.Answers).ThenBy(v => v.Number)
            .Take(ListLength)
            .Select(v => new DemandValueDto(v.Number.ToString(CultureInfo.InvariantCulture), v.Answers, v.NoMatch, inShop(v.Number)))];

    // Per value: every time it was recorded, its answers, and those where no search with it found anything.
    private static IEnumerable<(List<T> Values, int Answers, int NoMatch)> Count<T>(
        IReadOnlyList<ChatAnswer> answers, Func<ChatSearch, T[]> values, IEqualityComparer<T> comparer) =>
        answers.SelectMany(a => a.Searches.SelectMany(s => values(s).Select(value => (Value: value, AnswerId: a.Id, s.ResultCount))))
            .GroupBy(x => x.Value, comparer)
            .Select(g =>
            {
                var perAnswer = g.GroupBy(x => x.AnswerId).ToList();
                return (g.Select(x => x.Value).ToList(), perAnswer.Count, perAnswer.Count(a => a.All(x => x.ResultCount == 0)));
            });

    private static string MostUsed(List<string> spellings)
        => spellings.CountBy(s => s).OrderByDescending(s => s.Value).ThenBy(s => s.Key, StringComparer.Ordinal).First().Key;

    private static bool Same(string a, string b) => a.Equals(b, StringComparison.OrdinalIgnoreCase);
    private static bool Contains(string? text, string part) => text?.Contains(part, StringComparison.OrdinalIgnoreCase) == true;
}
