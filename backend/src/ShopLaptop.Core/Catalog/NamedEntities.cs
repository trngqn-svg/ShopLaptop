namespace ShopLaptop.Core.Catalog;

// Brand and Category share one shape and one set of rules (docs/api/brands.md, categories.md).
public interface INamedEntity
{
    int Id { get; set; }
    string Name { get; set; }
    string Slug { get; set; }
}

public class Brand : INamedEntity
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Slug { get; set; } = "";
}

public class Category : INamedEntity
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Slug { get; set; } = "";
}
