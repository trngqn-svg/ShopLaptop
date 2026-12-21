namespace ShopLaptop.Core.Catalog;

public sealed record BrandDto(int Id, string Name, string Slug);

public sealed record CategoryDto(int Id, string Name, string Slug);

// Validated by the service after trimming (see "Name" rules in the contracts), so no attributes here.
public sealed class BrandRequest
{
    public string? Name { get; init; }
}

public sealed class CategoryRequest
{
    public string? Name { get; init; }
}
