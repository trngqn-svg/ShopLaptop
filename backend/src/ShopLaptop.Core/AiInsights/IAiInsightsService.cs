namespace ShopLaptop.Core.AiInsights;

// docs/api/ai-insights.md
public interface IAiInsightsService
{
    /// <exception cref="Exceptions.ValidationException">errors.days when not 7, 30 or 90</exception>
    Task<AiInsightsDto> GetAsync(int days, CancellationToken ct);
}
