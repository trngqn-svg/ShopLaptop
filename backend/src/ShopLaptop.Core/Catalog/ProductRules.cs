using ShopLaptop.Core.Common;
using ShopLaptop.Core.Exceptions;

namespace ShopLaptop.Core.Catalog;

// Field rules from docs/api/products.md#shared-behaviour. Brand/category existence is checked by the service.
public static class ProductRules
{
    public const decimal MaxPrice = 999_999_999m;
    public const int MaxImages = 10;
    public const int MaxImageUrlLength = 500;
    public const int MaxSearchLength = 100;
    public static readonly string[] Sorts = ["newest", "price_asc", "price_desc", "name_asc", "discount_desc"];

    public sealed record Clean(
        string Sku, string Name, string Slug, string? Description, decimal Price, int Stock, int BrandId, int CategoryId,
        string Cpu, string? Gpu, int RamGb, int StorageGb, decimal ScreenInches, bool IsActive, List<string> ImageUrls);

    /// <summary>Trims and checks every field. Returns the cleaned values, or null with the errors filled in.</summary>
    public static Clean? Normalize(ProductRequest r, bool isCreate, Dictionary<string, string[]> errors)
    {
        void Error(string field, string message) => errors[field] = [message];

        var sku = Required(r.Sku, "sku", 50);
        var name = Required(r.Name, "name", 200);
        var cpu = Required(r.Cpu, "cpu", 100);
        var description = Optional(r.Description, "description", 5000);
        var gpu = Optional(r.Gpu, "gpu", 100);

        if (r.Price is not { } price) Error("price", "Price is required.");
        else if (!IsMoney(price)) Error("price", MoneyMessage);

        var stock = 0;
        if (isCreate)
        {
            if (r.Stock is not { } s) Error("stock", "Stock is required.");
            else if (s < 0) Error("stock", "Stock cannot be negative.");
            else stock = s;
        }

        if (r.BrandId is null) Error("brandId", "Brand is required.");
        if (r.CategoryId is null) Error("categoryId", "Category is required.");
        if (r.RamGb is not > 0) Error("ramGb", "RAM must be greater than 0.");
        if (r.StorageGb is not > 0) Error("storageGb", "Storage must be greater than 0.");
        if (r.ScreenInches is not { } inches || inches < 0.1m || inches > 99.9m || decimal.Round(inches, 1) != inches)
            Error("screenInches", "Screen size must be between 0.1 and 99.9 with at most 1 decimal.");

        var isActive = r.IsActive ?? (isCreate ? true : (bool?)null);
        if (isActive is null) Error("isActive", "isActive is required.");

        var images = r.ImageUrls ?? [];
        if (images.Count > MaxImages) Error("imageUrls", $"At most {MaxImages} images.");
        else if (!images.All(IsHttpUrl)) Error("imageUrls", $"Each image must be an absolute http(s) URL of at most {MaxImageUrlLength} characters.");

        var slug = "";
        if (sku is not null && name is not null)
        {
            slug = NamedEntityRules.Slugify($"{name} {sku}");
            if (slug.Length == 0) Error("name", "Name or sku must contain a letter or a digit.");
        }

        if (errors.Count > 0) return null;
        return new Clean(sku!, name!, slug, description, r.Price!.Value, stock, r.BrandId!.Value, r.CategoryId!.Value,
            cpu!, gpu, r.RamGb!.Value, r.StorageGb!.Value, r.ScreenInches!.Value, isActive!.Value, images);

        string? Required(string? value, string field, int max)
        {
            var v = value?.Trim() ?? "";
            if (v.Length == 0) { Error(field, $"{field} is required."); return null; }
            if (v.Length > max) { Error(field, $"{field} must be at most {max} characters."); return null; }
            return v;
        }

        string? Optional(string? value, string field, int max)
        {
            var v = value?.Trim();
            if (string.IsNullOrEmpty(v)) return null;
            if (v.Length > max) Error(field, $"{field} must be at most {max} characters.");
            return v;
        }
    }

    /// <exception cref="ValidationException">errors.stock when missing or negative</exception>
    public static int ValidStock(UpdateStockRequest r)
        => r.Stock is >= 0 ? r.Stock.Value
            : throw new ValidationException(new Dictionary<string, string[]> { ["stock"] = ["Stock must be 0 or more."] });

    /// <summary>Checks the sale settings against the regular price. Dates come back in UTC.</summary>
    /// <exception cref="ValidationException">errors.isEnabled, salePrice, startsAt, endsAt</exception>
    public static ProductSaleDto ValidSale(UpdateSaleRequest r, decimal price)
    {
        var errors = new Dictionary<string, string[]>();
        if (r.IsEnabled is null) errors["isEnabled"] = ["isEnabled is required."];

        if (r.SalePrice is { } salePrice && !IsMoney(salePrice)) errors["salePrice"] = [MoneyMessage];
        else if (r.IsEnabled == true && r.SalePrice is null) errors["salePrice"] = ["Sale price is required while the sale is on."];
        else if (r.IsEnabled == true && r.SalePrice >= price) errors["salePrice"] = ["Sale price must be below the regular price."];

        var startsAt = Utc(r.StartsAt, "startsAt");
        var endsAt = Utc(r.EndsAt, "endsAt");
        if (startsAt >= endsAt) errors["endsAt"] = ["The end must be after the start."];

        if (errors.Count > 0) throw new ValidationException(errors);
        return new ProductSaleDto(r.IsEnabled!.Value, r.SalePrice, startsAt, endsAt);

        // JSON dates without an offset arrive as Unspecified: we cannot know which moment they mean.
        DateTime? Utc(DateTime? value, string field)
        {
            if (value?.Kind == DateTimeKind.Unspecified) errors[field] = [$"{field} must include an offset, e.g. Z or +07:00."];
            return value?.ToUniversalTime();
        }
    }

    /// <exception cref="ValidationException">errors.page, pageSize, minPrice, maxPrice, sort, q, cpu, gpu</exception>
    public static void EnsureValid(ProductQuery q)
    {
        new PageQuery(q.Page, q.PageSize).EnsureValid();
        var errors = new Dictionary<string, string[]>();
        if (q.MinPrice < 0) errors["minPrice"] = ["minPrice cannot be negative."];
        if (q.MaxPrice < 0) errors["maxPrice"] = ["maxPrice cannot be negative."];
        if (q.MinPrice > q.MaxPrice) errors["minPrice"] = ["minPrice cannot be greater than maxPrice."];
        if (q.Sort is not null && !Sorts.Contains(q.Sort)) errors["sort"] = [$"sort must be one of: {string.Join(", ", Sorts)}."];
        if (q.Q?.Trim().Length > MaxSearchLength) errors["q"] = [$"q must be at most {MaxSearchLength} characters."];
        if (q.Cpu?.Trim().Length > MaxSearchLength) errors["cpu"] = [$"cpu must be at most {MaxSearchLength} characters."];
        if (q.Gpu?.Any(g => g?.Trim().Length > MaxSearchLength) == true) errors["gpu"] = [$"Each gpu must be at most {MaxSearchLength} characters."];
        if (errors.Count > 0) throw new ValidationException(errors);
    }

    private static readonly string MoneyMessage = $"Must be a whole amount in VND, greater than 0 and at most {MaxPrice}.";

    private static bool IsMoney(decimal value) => value > 0 && value <= MaxPrice && decimal.Truncate(value) == value;

    private static bool IsHttpUrl(string? url)
        => url is { Length: > 0 and <= MaxImageUrlLength }
           && Uri.TryCreate(url, UriKind.Absolute, out var uri)
           && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);
}
