using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using ShopLaptop.Core.Catalog;
using ShopLaptop.Core.Common;
using ShopLaptop.Core.Exceptions;
using ShopLaptop.Infrastructure.Data;

namespace ShopLaptop.Infrastructure.Catalog;

// docs/api/products.md.
public sealed class ProductService(AppDbContext db) : IProductService
{
    private static readonly Expression<Func<Product, ProductSummaryDto>> ToSummary = p => new ProductSummaryDto(
        p.Id, p.Sku, p.Name, p.Slug, p.Price, p.Stock,
        new BrandDto(p.Brand.Id, p.Brand.Name, p.Brand.Slug), new CategoryDto(p.Category.Id, p.Category.Name, p.Category.Slug),
        p.Cpu, p.Gpu, p.RamGb, p.StorageGb, p.ScreenInches,
        p.Images.OrderBy(i => i.SortOrder).Select(i => i.Url).FirstOrDefault(), p.IsActive);

    private static readonly Expression<Func<Product, ProductDto>> ToDetail = p => new ProductDto(
        p.Id, p.Sku, p.Name, p.Slug, p.Price, p.Stock,
        new BrandDto(p.Brand.Id, p.Brand.Name, p.Brand.Slug), new CategoryDto(p.Category.Id, p.Category.Name, p.Category.Slug),
        p.Cpu, p.Gpu, p.RamGb, p.StorageGb, p.ScreenInches,
        p.Images.OrderBy(i => i.SortOrder).Select(i => i.Url).FirstOrDefault(), p.IsActive,
        p.Description, p.Images.OrderBy(i => i.SortOrder).Select(i => i.Url).ToList(), p.CreatedAt, p.UpdatedAt);

    public async Task<PagedResult<ProductSummaryDto>> ListAsync(ProductQuery q, CancellationToken ct)
    {
        ProductRules.EnsureValid(q);
        var query = db.Products.AsNoTracking();
        if (!q.IncludeInactive) query = query.Where(p => p.IsActive);

        var text = q.Q?.Trim().ToLower();
        if (!string.IsNullOrEmpty(text)) query = query.Where(p => p.Name.ToLower().Contains(text) || p.Sku.ToLower().Contains(text));
        var cpu = q.Cpu?.Trim().ToLower();
        if (!string.IsNullOrEmpty(cpu)) query = query.Where(p => p.Cpu.ToLower().Contains(cpu));
        var gpus = (q.Gpu ?? []).Where(g => !string.IsNullOrWhiteSpace(g)).Select(g => g!.Trim().ToLower()).ToArray();
        if (gpus.Length > 0) query = query.Where(p => p.Gpu != null && gpus.Any(g => p.Gpu.ToLower().Contains(g)));
        if (q.BrandId is { Length: > 0 } brands) query = query.Where(p => brands.Contains(p.BrandId));
        if (q.CategoryId is { Length: > 0 } categories) query = query.Where(p => categories.Contains(p.CategoryId));
        if (q.RamGb is { Length: > 0 } rams) query = query.Where(p => rams.Contains(p.RamGb));
        if (q.StorageGb is { Length: > 0 } storages) query = query.Where(p => storages.Contains(p.StorageGb));
        if (q.MinPrice is { } min) query = query.Where(p => p.Price >= min);
        if (q.MaxPrice is { } max) query = query.Where(p => p.Price <= max);

        var total = await query.CountAsync(ct);
        IOrderedQueryable<Product> sorted = q.Sort switch
        {
            "price_asc" => query.OrderBy(p => p.Price),
            "price_desc" => query.OrderByDescending(p => p.Price),
            "name_asc" => query.OrderBy(p => p.Name.ToLower()),
            _ => query.OrderByDescending(p => p.CreatedAt),
        };
        var items = await sorted.ThenBy(p => p.Id)
            .Skip((q.Page - 1) * q.PageSize).Take(q.PageSize)
            .Select(ToSummary)
            .ToListAsync(ct);
        return new PagedResult<ProductSummaryDto>(items, q.Page, q.PageSize, total);
    }

    public Task<ProductDto> GetAsync(int id, bool asAdmin, CancellationToken ct)
        => FindAsync(db.Products.Where(p => p.Id == id && (asAdmin || p.IsActive)), ct);

    public Task<ProductDto> GetBySlugAsync(string slug, bool asAdmin, CancellationToken ct)
        => FindAsync(db.Products.Where(p => p.Slug == slug && (asAdmin || p.IsActive)), ct);

    public async Task<ProductDto> CreateAsync(ProductRequest request, CancellationToken ct)
    {
        var clean = await ValidateAsync(request, isCreate: true, exceptId: null, ct);
        var now = DateTime.UtcNow;
        var product = new Product { Stock = clean.Stock, CreatedAt = now };
        Apply(product, clean, now);
        db.Products.Add(product);
        await SaveAsync(ct);
        // Read back so the response matches a later GET exactly (DB rounding of timestamps and decimals).
        return await GetAsync(product.Id, asAdmin: true, ct);
    }

    public async Task<ProductDto> UpdateAsync(int id, ProductRequest request, CancellationToken ct)
    {
        var product = await db.Products.Include(p => p.Images).SingleOrDefaultAsync(p => p.Id == id, ct) ?? throw NotFound();
        var clean = await ValidateAsync(request, isCreate: false, exceptId: id, ct);
        db.ProductImages.RemoveRange(product.Images);
        Apply(product, clean, DateTime.UtcNow);
        await SaveAsync(ct);
        return await GetAsync(id, asAdmin: true, ct);
    }

    public async Task<ProductDto> UpdateStockAsync(int id, UpdateStockRequest request, CancellationToken ct)
    {
        var stock = ProductRules.ValidStock(request);
        var product = await db.Products.SingleOrDefaultAsync(p => p.Id == id, ct) ?? throw NotFound();
        product.Stock = stock;
        product.UpdatedAt = DateTime.UtcNow;
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateConcurrencyException) { throw new ConflictException("Product was changed. Try again."); }
        return await GetAsync(id, asAdmin: true, ct);
    }

    public async Task DeleteAsync(int id, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var updated = await db.Products.Where(p => p.Id == id)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.IsActive, false).SetProperty(p => p.UpdatedAt, now), ct);
        if (updated == 0) throw NotFound();
    }

    private async Task<ProductDto> FindAsync(IQueryable<Product> query, CancellationToken ct)
        => await query.AsNoTracking().Select(ToDetail).SingleOrDefaultAsync(ct) ?? throw NotFound();

    private async Task<ProductRules.Clean> ValidateAsync(ProductRequest request, bool isCreate, int? exceptId, CancellationToken ct)
    {
        var errors = new Dictionary<string, string[]>();
        var clean = ProductRules.Normalize(request, isCreate, errors);
        if (request.BrandId is { } brandId && !await db.Brands.AnyAsync(b => b.Id == brandId, ct))
            errors["brandId"] = ["Brand does not exist."];
        if (request.CategoryId is { } categoryId && !await db.Categories.AnyAsync(c => c.Id == categoryId, ct))
            errors["categoryId"] = ["Category does not exist."];
        if (errors.Count > 0) throw new ValidationException(errors);

        var sku = clean!.Sku.ToLower();
        if (await db.Products.AnyAsync(p => p.Id != exceptId && (p.Sku.ToLower() == sku || p.Slug == clean.Slug), ct))
            throw Conflict();
        return clean;
    }

    private static void Apply(Product p, ProductRules.Clean c, DateTime now)
    {
        p.Sku = c.Sku;
        p.Name = c.Name;
        p.Slug = c.Slug;
        p.Description = c.Description;
        p.Price = c.Price;
        p.BrandId = c.BrandId;
        p.CategoryId = c.CategoryId;
        p.Cpu = c.Cpu;
        p.Gpu = c.Gpu;
        p.RamGb = c.RamGb;
        p.StorageGb = c.StorageGb;
        p.ScreenInches = c.ScreenInches;
        p.IsActive = c.IsActive;
        p.UpdatedAt = now;
        p.Images = c.ImageUrls.Select((url, i) => new ProductImage { Url = url, SortOrder = i }).ToList();
    }

    // The pre-check is not atomic; the unique indexes on sku and slug catch a concurrent duplicate.
    private async Task SaveAsync(CancellationToken ct)
    {
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            throw Conflict();
        }
    }

    private static NotFoundException NotFound() => new("Product not found.");
    private static ConflictException Conflict() => new("Product already exists.");
}
