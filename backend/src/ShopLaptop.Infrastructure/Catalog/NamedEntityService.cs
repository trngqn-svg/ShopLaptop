using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using ShopLaptop.Core.Catalog;
using ShopLaptop.Core.Common;
using ShopLaptop.Core.Exceptions;
using ShopLaptop.Infrastructure.Data;

namespace ShopLaptop.Infrastructure.Catalog;

// CRUD for Brand and Category. Name uniqueness (case-insensitive) is enforced through the unique slug:
// names equal ignoring case always give the same slug.
public sealed class NamedEntityService<TEntity, TDto>(AppDbContext db, string label, Expression<Func<TEntity, TDto>> toDto)
    : INamedEntityService<TDto> where TEntity : class, INamedEntity, new()
{
    private readonly Func<TEntity, TDto> _map = toDto.Compile();
    private DbSet<TEntity> Set => db.Set<TEntity>();

    public async Task<PagedResult<TDto>> ListAsync(PageQuery query, CancellationToken ct)
    {
        query.EnsureValid();
        var all = Set.AsNoTracking();
        var total = await all.CountAsync(ct);
        var items = await all
            .OrderBy(e => e.Name.ToLower()).ThenBy(e => e.Id)
            .Skip((query.Page - 1) * query.PageSize).Take(query.PageSize)
            .Select(toDto)
            .ToListAsync(ct);
        return new PagedResult<TDto>(items, query.Page, query.PageSize, total);
    }

    public async Task<TDto> GetAsync(int id, CancellationToken ct)
        => _map(await Set.AsNoTracking().SingleOrDefaultAsync(e => e.Id == id, ct) ?? throw NotFound());

    public async Task<TDto> CreateAsync(string? name, CancellationToken ct)
    {
        var (cleanName, slug) = NamedEntityRules.Normalize(name);
        await ThrowIfSlugTakenAsync(slug, exceptId: null, ct);
        var entity = new TEntity { Name = cleanName, Slug = slug };
        Set.Add(entity);
        await SaveAsync(ct);
        return _map(entity);
    }

    public async Task<TDto> UpdateAsync(int id, string? name, CancellationToken ct)
    {
        var (cleanName, slug) = NamedEntityRules.Normalize(name);
        var entity = await Set.SingleOrDefaultAsync(e => e.Id == id, ct) ?? throw NotFound();
        await ThrowIfSlugTakenAsync(slug, exceptId: id, ct);
        entity.Name = cleanName;
        entity.Slug = slug;
        await SaveAsync(ct);
        return _map(entity);
    }

    public async Task DeleteAsync(int id, CancellationToken ct)
    {
        try
        {
            if (await Set.Where(e => e.Id == id).ExecuteDeleteAsync(ct) == 0) throw NotFound();
        }
        catch (PostgresException ex) when (ex.SqlState is PostgresErrorCodes.RestrictViolation or PostgresErrorCodes.ForeignKeyViolation)
        {
            // Products reference it (FK with ON DELETE RESTRICT).
            throw new ConflictException($"{label} is still used by products.");
        }
    }

    private async Task ThrowIfSlugTakenAsync(string slug, int? exceptId, CancellationToken ct)
    {
        if (await Set.AnyAsync(e => e.Slug == slug && e.Id != exceptId, ct)) throw Conflict();
    }

    // The check above is not atomic; the unique index catches a concurrent duplicate.
    private async Task SaveAsync(CancellationToken ct)
    {
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            throw Conflict();
        }
    }

    private NotFoundException NotFound() => new($"{label} not found.");
    private ConflictException Conflict() => new($"{label} already exists.");
}
