namespace ShopLaptop.Core.Catalog;

// docs/domain-model.md#entities. Never hard-deleted: IsActive = false hides it (business rule 6).
public class Product
{
    public int Id { get; set; }
    public string Sku { get; set; } = "";
    public string Name { get; set; } = "";
    public string Slug { get; set; } = "";
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public int Stock { get; set; }
    public int BrandId { get; set; }
    public Brand Brand { get; set; } = null!;
    public int CategoryId { get; set; }
    public Category Category { get; set; } = null!;
    public string Cpu { get; set; } = "";
    public string? Gpu { get; set; }
    public int RamGb { get; set; }
    public int StorageGb { get; set; }
    public decimal ScreenInches { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public List<ProductImage> Images { get; set; } = [];

    // Concurrency token, mapped to Postgres xmin.
    public uint Version { get; set; }
}

public class ProductImage
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string Url { get; set; } = "";
    public int SortOrder { get; set; }
}
