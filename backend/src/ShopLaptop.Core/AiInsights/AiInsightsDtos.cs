namespace ShopLaptop.Core.AiInsights;

// Shapes from docs/api/ai-insights.md#schemas.
public sealed record AiInsightsDto(
    DateOnly From, DateOnly To, AiTotalsDto Totals, IReadOnlyList<DailyAnswersDto> Daily, DemandDto Demand,
    IReadOnlyList<BudgetDto> Budgets, int NoBudgetCount, IReadOnlyList<MissedSearchDto> LatestMisses,
    IReadOnlyList<SuggestedProductDto> TopProducts);

public sealed record AiTotalsDto(int Answers, int AnswersWithSearch, int AnswersWithoutMatch, int Suggestions, int Clicks);

public sealed record DailyAnswersDto(DateOnly Date, int Answers);

public sealed record DemandDto(
    IReadOnlyList<DemandValueDto> Brands, IReadOnlyList<DemandValueDto> Categories, IReadOnlyList<DemandValueDto> Cpus,
    IReadOnlyList<DemandValueDto> Gpus, IReadOnlyList<DemandValueDto> RamGb, IReadOnlyList<DemandValueDto> StorageGb);

public sealed record DemandValueDto(string Value, int AnswerCount, int NoMatchCount, bool InShop);

public sealed record BudgetDto(decimal? UpTo, int AnswerCount);

public sealed record MissedSearchDto(
    DateOnly Date, IReadOnlyList<string> Brands, IReadOnlyList<string> Categories, string? Cpu, IReadOnlyList<string> Gpus,
    IReadOnlyList<int> RamGb, IReadOnlyList<int> StorageGb, decimal? MinPrice, decimal? MaxPrice, bool OnSale, bool HasText);

public sealed record SuggestedProductDto(int ProductId, string Name, string? ThumbnailUrl, int SuggestionCount, int ClickCount);
