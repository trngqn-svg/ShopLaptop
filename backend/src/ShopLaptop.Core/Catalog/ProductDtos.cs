namespace ShopLaptop.Core.Catalog;

// Shapes from docs/api/products.md#schemas.
public sealed record ProductSummaryDto(
    int Id, string Sku, string Name, string Slug, decimal Price, decimal FinalPrice, int? DiscountPercent, decimal? AverageRating, int ReviewCount, int Stock, BrandDto Brand, CategoryDto Category,
    string Cpu, string? Gpu, int RamGb, int StorageGb, decimal ScreenInches, string? ThumbnailUrl, bool IsActive);

// Sale is null unless the caller is an Admin.
public sealed record ProductDto(
    int Id, string Sku, string Name, string Slug, decimal Price, decimal FinalPrice, int? DiscountPercent, decimal? AverageRating, int ReviewCount, int Stock, BrandDto Brand, CategoryDto Category,
    string Cpu, string? Gpu, int RamGb, int StorageGb, decimal ScreenInches, string? ThumbnailUrl, bool IsActive,
    string? Description, IReadOnlyList<string> ImageUrls, ProductSaleDto? Sale, DateTime CreatedAt, DateTime UpdatedAt);

public sealed record ProductSaleDto(bool IsEnabled, decimal? SalePrice, DateTime? StartsAt, DateTime? EndsAt);

// Create and update share one class; Stock is used only on create, IsActive defaults to true only on create.
// Everything is nullable so the service, not model binding, reports missing fields (see ProductRules).
public sealed class ProductRequest
{
    public string? Sku { get; init; }
    public string? Name { get; init; }
    public string? Description { get; init; }
    public decimal? Price { get; init; }
    public int? Stock { get; init; }
    public int? BrandId { get; init; }
    public int? CategoryId { get; init; }
    public string? Cpu { get; init; }
    public string? Gpu { get; init; }
    public int? RamGb { get; init; }
    public int? StorageGb { get; init; }
    public decimal? ScreenInches { get; init; }
    public bool? IsActive { get; init; }
    public List<string>? ImageUrls { get; init; }
}

public sealed class UpdateStockRequest
{
    public int? Stock { get; init; }
}

public sealed class UpdateSaleRequest
{
    public bool? IsEnabled { get; init; }
    public decimal? SalePrice { get; init; }
    public DateTime? StartsAt { get; init; }
    public DateTime? EndsAt { get; init; }
}

public sealed record ProductQuery(
    int Page = 1, int PageSize = 20, string? Q = null, int[]? BrandId = null, int[]? CategoryId = null,
    decimal? MinPrice = null, decimal? MaxPrice = null, string? Cpu = null, string?[]? Gpu = null, int[]? RamGb = null, int[]? StorageGb = null,
    string? Sort = null, bool IncludeInactive = false, bool OnSale = false);
