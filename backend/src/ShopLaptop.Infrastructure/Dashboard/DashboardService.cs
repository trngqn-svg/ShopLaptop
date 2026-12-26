using Microsoft.EntityFrameworkCore;
using ShopLaptop.Core.Dashboard;
using ShopLaptop.Core.Orders;
using ShopLaptop.Infrastructure.Data;

namespace ShopLaptop.Infrastructure.Dashboard;

// docs/api/dashboard.md. The database groups and counts; DashboardRules turns the groups into the numbers shown.
// shortcut: reads every order in the range; add an index on Orders.CreatedAt when the shop has tens of thousands of orders.
public sealed class DashboardService(AppDbContext db) : IDashboardService
{
    public async Task<DashboardDto> GetAsync(int days, CancellationToken ct)
    {
        DashboardRules.EnsureValidDays(days);
        var today = DashboardRules.VietnamDay(DateTime.UtcNow);
        return new DashboardDto(await AttentionAsync(ct), await SalesAsync(today.AddDays(1 - days), today, ct));
    }

    private async Task<AttentionDto> AttentionAsync(CancellationToken ct)
    {
        var low = db.Products.AsNoTracking().Where(p => p.Stock <= DashboardRules.LowStock);
        var lowestStock = await low
            .OrderBy(p => p.Stock).ThenBy(p => p.Id)
            .Take(DashboardRules.ListLength)
            .Select(p => new StockItemDto(
                p.Id, p.Name, p.Sku, p.Images.OrderBy(i => i.SortOrder).Select(i => i.Url).FirstOrDefault(), p.Stock))
            .ToListAsync(ct);
        return new AttentionDto(
            await db.Orders.CountAsync(o => o.Status == OrderStatus.Pending, ct),
            await db.Reviews.CountAsync(r => r.RecheckRequestedAt != null && r.DeletedAt == null, ct),
            await low.CountAsync(p => p.Stock > 0, ct),
            await low.CountAsync(p => p.Stock == 0, ct),
            lowestStock);
    }

    private async Task<SalesDto> SalesAsync(DateOnly from, DateOnly to, CancellationToken ct)
    {
        var start = DashboardRules.StartOfDayUtc(from);
        var end = DashboardRules.StartOfDayUtc(to.AddDays(1));
        var orders = db.Orders.AsNoTracking().Where(o => o.CreatedAt >= start && o.CreatedAt < end);

        var totals = await orders
            .GroupBy(o => new { Day = o.CreatedAt.AddHours(DashboardRules.VietnamUtcOffsetHours).Date, o.Status })
            .Select(g => new { g.Key.Day, g.Key.Status, Count = g.Count(), Total = g.Sum(o => o.Total) })
            .ToListAsync(ct);

        var topProducts = await orders
            .Where(o => o.Status != OrderStatus.Cancelled)
            .SelectMany(o => o.Items)
            .GroupBy(i => i.ProductId)
            .Select(g => new { ProductId = g.Key, Units = g.Sum(i => i.Quantity) })
            .OrderByDescending(g => g.Units).ThenBy(g => g.ProductId)
            .Take(DashboardRules.ListLength)
            .Join(db.Products, g => g.ProductId, p => p.Id, (g, p) => new { g.Units, Product = p })
            .OrderByDescending(x => x.Units).ThenBy(x => x.Product.Id) // a join does not keep the order
            .Select(x => new TopProductDto(
                x.Product.Id, x.Product.Name, x.Product.Images.OrderBy(i => i.SortOrder).Select(i => i.Url).FirstOrDefault(), x.Units))
            .ToListAsync(ct);

        return DashboardRules.Summarize(
            from, to,
            totals.Select(t => new DashboardRules.DayTotal(DateOnly.FromDateTime(t.Day), t.Status, t.Count, t.Total)).ToList(),
            topProducts);
    }
}
