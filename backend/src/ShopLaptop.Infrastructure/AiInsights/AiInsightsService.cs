using Microsoft.EntityFrameworkCore;
using ShopLaptop.Core.AiInsights;
using ShopLaptop.Core.Dashboard;
using ShopLaptop.Infrastructure.Data;

namespace ShopLaptop.Infrastructure.AiInsights;

// docs/api/ai-insights.md. AiInsightsRules turns the recorded answers into the numbers shown.
// shortcut: reads every answer of the period into memory; count in SQL when there are tens of thousands per 90 days.
public sealed class AiInsightsService(AppDbContext db) : IAiInsightsService
{
    public async Task<AiInsightsDto> GetAsync(int days, CancellationToken ct)
    {
        DashboardRules.EnsureValidDays(days);
        var to = DashboardRules.VietnamDay(DateTime.UtcNow);
        var from = to.AddDays(1 - days);
        var start = DashboardRules.StartOfDayUtc(from);
        var end = DashboardRules.StartOfDayUtc(to.AddDays(1));

        var inPeriod = db.ChatAnswers.AsNoTracking().Where(a => a.CreatedAt >= start && a.CreatedAt < end);
        var answers = await inPeriod.Include(a => a.Searches.OrderBy(s => s.Id)).ToListAsync(ct);
        var suggested = await inPeriod.SelectMany(a => a.Suggestions)
            .GroupBy(s => s.ProductId)
            .Select(g => new { ProductId = g.Key, Count = g.Count(), Clicks = g.Count(s => s.ClickedAt != null) })
            .ToListAsync(ct);
        var shop = await db.Products.AsNoTracking().Where(p => p.IsActive)
            .Select(p => new AiInsightsRules.ProductSpecs(p.Brand.Name, p.Category.Name, p.Cpu, p.Gpu, p.RamGb, p.StorageGb))
            .ToListAsync(ct);

        var top = suggested.OrderByDescending(s => s.Count).ThenByDescending(s => s.Clicks).ThenBy(s => s.ProductId)
            .Take(AiInsightsRules.ListLength).ToList();
        var topIds = top.Select(s => s.ProductId).ToList();
        var products = await db.Products.AsNoTracking().Where(p => topIds.Contains(p.Id))
            .Select(p => new { p.Id, p.Name, Thumbnail = p.Images.OrderBy(i => i.SortOrder).Select(i => i.Url).FirstOrDefault() })
            .ToDictionaryAsync(p => p.Id, ct);

        var (budgets, noBudget) = AiInsightsRules.Budgets(answers);
        return new AiInsightsDto(
            from, to,
            new AiTotalsDto(
                answers.Count, answers.Count(a => a.Searches.Count > 0), answers.Count(AiInsightsRules.FoundNothing),
                suggested.Sum(s => s.Count), suggested.Sum(s => s.Clicks)),
            AiInsightsRules.Daily(from, to, answers), AiInsightsRules.Demand(answers, shop), budgets, noBudget,
            AiInsightsRules.LatestMisses(answers),
            [.. top.Select(s => new SuggestedProductDto(s.ProductId, products[s.ProductId].Name, products[s.ProductId].Thumbnail, s.Count, s.Clicks))]);
    }
}
