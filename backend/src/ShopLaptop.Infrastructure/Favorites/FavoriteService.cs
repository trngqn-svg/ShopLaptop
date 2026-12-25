using Microsoft.EntityFrameworkCore;
using Npgsql;
using ShopLaptop.Core.Catalog;
using ShopLaptop.Core.Common;
using ShopLaptop.Core.Exceptions;
using ShopLaptop.Core.Favorites;
using ShopLaptop.Infrastructure.Catalog;
using ShopLaptop.Infrastructure.Data;

namespace ShopLaptop.Infrastructure.Favorites;

// docs/api/favorites.md. Inactive products keep their row but are neither listed nor counted (business rule 11).
public sealed class FavoriteService(AppDbContext db) : IFavoriteService
{
    private const int MaxFavorites = 100;

    public async Task<PagedResult<ProductSummaryDto>> ListAsync(string userId, PageQuery q, CancellationToken ct)
    {
        q.EnsureValid();
        var total = await Active(userId).CountAsync(ct);
        var items = await db.Products.AsNoTracking().WithFinalPrice(DateTime.UtcNow)
            .Join(Active(userId), x => x.Product.Id, f => f.ProductId, (x, f) => new { Priced = x, f.CreatedAt })
            .OrderByDescending(x => x.CreatedAt).ThenByDescending(x => x.Priced.Product.Id)
            .Skip((q.Page - 1) * q.PageSize).Take(q.PageSize)
            .Select(x => x.Priced)
            .Select(ProductService.ToSummary)
            .ToListAsync(ct);
        return new PagedResult<ProductSummaryDto>(items, q.Page, q.PageSize, total);
    }

    public async Task AddAsync(string userId, int productId, CancellationToken ct)
    {
        if (!await db.Products.AnyAsync(p => p.Id == productId && p.IsActive, ct)) throw new NotFoundException("Product not found.");
        if (await Active(userId).AnyAsync(f => f.ProductId == productId, ct)) return;
        // shortcut: adds sent at the same moment can pass 100 by a few; lock per user if the limit must be exact.
        if (await Active(userId).CountAsync(ct) >= MaxFavorites) throw new ConflictException("Your favorites list is full.");

        db.Favorites.Add(new Favorite { UserId = userId, ProductId = productId, CreatedAt = DateTime.UtcNow });
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            // The same add arrived twice at once and the other one saved it.
        }
    }

    public Task RemoveAsync(string userId, int productId, CancellationToken ct)
        => db.Favorites.Where(f => f.UserId == userId && f.ProductId == productId).ExecuteDeleteAsync(ct);

    private IQueryable<Favorite> Active(string userId)
        => db.Favorites.AsNoTracking().Where(f => f.UserId == userId && f.Product.IsActive);
}
