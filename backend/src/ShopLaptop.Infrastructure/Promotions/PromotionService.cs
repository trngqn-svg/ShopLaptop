using Microsoft.EntityFrameworkCore;
using Npgsql;
using ShopLaptop.Core.Common;
using ShopLaptop.Core.Exceptions;
using ShopLaptop.Core.Orders;
using ShopLaptop.Core.Promotions;
using ShopLaptop.Infrastructure.Data;
using ShopLaptop.Infrastructure.Orders;

namespace ShopLaptop.Infrastructure.Promotions;

// docs/api/promotions.md. Uses are counted by OrderService.
public sealed class PromotionService(AppDbContext db) : IPromotionService
{
    private sealed class Row
    {
        public required Promotion Promotion { get; init; }
        public required PromotionStatus Status { get; init; }
    }

    public async Task<PagedResult<PromotionDto>> ListAsync(PromotionQuery q, CancellationToken ct)
    {
        var status = PromotionRules.EnsureValid(q);
        var rows = Rows();
        var text = q.Q?.Trim().ToUpperInvariant();
        if (!string.IsNullOrEmpty(text)) rows = rows.Where(r => r.Promotion.Code.Contains(text));
        if (status is not null) rows = rows.Where(r => r.Status == status);

        var total = await rows.CountAsync(ct);
        var page = await rows
            .OrderByDescending(r => r.Promotion.CreatedAt).ThenByDescending(r => r.Promotion.Id)
            .Skip((q.Page - 1) * q.PageSize).Take(q.PageSize)
            .ToListAsync(ct);
        return new PagedResult<PromotionDto>(page.Select(ToDto).ToList(), q.Page, q.PageSize, total);
    }

    public async Task<PromotionDto> GetAsync(int id, CancellationToken ct)
        => ToDto(await Rows().SingleOrDefaultAsync(r => r.Promotion.Id == id, ct) ?? throw NotFound());

    public async Task<PromotionDto> CreateAsync(CreatePromotionRequest request, CancellationToken ct)
    {
        var errors = new Dictionary<string, string[]>();
        var code = PromotionRules.NormalizeCode(request.Code);
        if (code is null) errors["code"] = ["A code has 3-20 characters: letters A-Z, digits and -."];
        var promotion = new Promotion { CreatedAt = DateTime.UtcNow };
        PromotionRules.Apply(request, promotion, errors);
        if (errors.Count > 0) throw new ValidationException(errors);

        promotion.Code = code!;
        db.Promotions.Add(promotion);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            throw new ConflictException("Code already exists.");
        }
        return await GetAsync(promotion.Id, ct);
    }

    public async Task<PromotionDto> UpdateAsync(int id, UpdatePromotionRequest request, CancellationToken ct)
    {
        var promotion = await db.Promotions.SingleOrDefaultAsync(p => p.Id == id, ct) ?? throw NotFound();
        var errors = new Dictionary<string, string[]>();
        PromotionRules.Apply(request, promotion, errors);
        if (errors.Count > 0) throw new ValidationException(errors);
        await db.SaveChangesAsync(ct); // writes the changed columns only, so a use counted meanwhile is kept
        return await GetAsync(id, ct);
    }

    public async Task DeleteAsync(int id, CancellationToken ct)
    {
        try
        {
            if (await db.Promotions.Where(p => p.Id == id).ExecuteDeleteAsync(ct) == 0) throw NotFound();
        }
        catch (PostgresException ex) when (ex.SqlState is PostgresErrorCodes.RestrictViolation or PostgresErrorCodes.ForeignKeyViolation)
        {
            // Orders reference it (FK with ON DELETE RESTRICT).
            throw new ConflictException("This code has been used. Turn it off instead.");
        }
    }

    public async Task<PromotionPreviewDto> PreviewAsync(string userId, PreviewPromotionRequest request, CancellationToken ct)
    {
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(request.Code)) errors["code"] = ["Code is required."];
        var lines = OrderRules.NormalizeLines(request.Items, errors);
        if (errors.Count > 0) throw new ValidationException(errors);

        var now = DateTime.UtcNow;
        var subtotal = (await db.PriceItemsAsync(lines, now, ct)).Subtotal();
        var code = PromotionRules.NormalizeCode(request.Code);
        var promotion = await db.Promotions.AsNoTracking().SingleOrDefaultAsync(p => p.Code == code, ct);
        await db.EnsureUsableAsync(promotion, userId, subtotal, now, ct);
        var discount = PromotionRules.Discount(promotion!, subtotal);
        return new PromotionPreviewDto(promotion!.Code, subtotal, discount, subtotal - discount);
    }

    // The first status that applies. In SQL, so the list can filter by it.
    private IQueryable<Row> Rows()
    {
        var now = DateTime.UtcNow;
        return db.Promotions.AsNoTracking().Select(p => new Row
        {
            Promotion = p,
            Status = !p.IsActive ? PromotionStatus.Disabled
                : p.EndsAt <= now ? PromotionStatus.Expired
                : p.StartsAt > now ? PromotionStatus.Scheduled
                : p.UsedCount >= p.UsageLimit ? PromotionStatus.UsedUp
                : PromotionStatus.Active,
        });
    }

    private static PromotionDto ToDto(Row r)
    {
        var p = r.Promotion;
        return new PromotionDto(p.Id, p.Code, p.Type, p.Value, p.MaxDiscount, p.MinSubtotal, p.StartsAt, p.EndsAt,
            p.UsageLimit, p.UsedCount, p.IsActive, r.Status, p.CreatedAt);
    }

    private static NotFoundException NotFound() => new("Promotion not found.");
}
