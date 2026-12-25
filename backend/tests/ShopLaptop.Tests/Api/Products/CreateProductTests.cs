using System.Net;
using System.Net.Http.Json;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Products;

// Acceptance criteria PRD-CREATE-* from docs/api/products.md.
public class CreateProductTests(ApiFactory factory) : ProductTestBase(factory)
{
    [Fact]
    public async Task PRD_CREATE_01_returns_201_with_slug_timestamps_and_location()
    {
        var brand = await CreateBrandAsync("Asus");
        var category = await CreateCategoryAsync("Gaming");
        string[] images = ["https://cdn.example.com/g16-1.jpg", "https://cdn.example.com/g16-2.jpg"];
        var body = ValidBody(brand, category, "G614JV-N3135W", "ASUS ROG Strix G16");
        body["description"] = "16-inch gaming laptop";
        body["price"] = 1499.00m;
        body["stock"] = 12;
        body["cpu"] = "Intel Core i7-13650HX";
        body["screenInches"] = 16.0m;
        body["imageUrls"] = images;
        body.Remove("isActive");

        var response = await PostAsync(body);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var json = await response.Content.ReadAsStringAsync();
        var p = (await response.Content.ReadFromJsonAsync<Product>())!;
        Assert.Equal("G614JV-N3135W", p.Sku);
        Assert.Equal("ASUS ROG Strix G16", p.Name);
        Assert.Equal("asus-rog-strix-g16-g614jv-n3135w", p.Slug);
        Assert.Equal("16-inch gaming laptop", p.Description);
        Assert.Equal(1499.00m, p.Price);
        Assert.Equal(12, p.Stock);
        Assert.Equal(brand, p.Brand.Id);
        Assert.Equal(category, p.Category.Id);
        Assert.Equal("Intel Core i7-13650HX", p.Cpu);
        Assert.Equal("NVIDIA RTX 4060", p.Gpu);
        Assert.Equal(16, p.RamGb);
        Assert.Equal(512, p.StorageGb);
        Assert.Equal(16.0m, p.ScreenInches);
        Assert.True(p.IsActive);
        Assert.Equal(images, p.ImageUrls);
        Assert.Equal(images[0], p.ThumbnailUrl);
        Assert.Equal(DateTimeKind.Utc, p.CreatedAt!.Value.Kind);
        Assert.Equal(p.CreatedAt, p.UpdatedAt);
        Assert.InRange(p.CreatedAt.Value, DateTime.UtcNow.AddMinutes(-1), DateTime.UtcNow.AddMinutes(1));

        var location = response.Headers.Location!;
        var path = location.IsAbsoluteUri ? location.AbsolutePath : location.OriginalString;
        Assert.Equal($"{Path}/{p.Id}", path);
        AssertSameJson(json, await (await GetAsync(path, "admin")).Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task PRD_CREATE_02_trims_blanks_to_null_and_applies_defaults()
    {
        var body = await BodyAsync(("name", "  ROG  "), ("gpu", " "), ("description", ""));
        body.Remove("imageUrls");
        body.Remove("isActive");

        var response = await PostAsync(body);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var p = (await response.Content.ReadFromJsonAsync<Product>())!;
        Assert.Equal("ROG", p.Name);
        Assert.Null(p.Gpu);
        Assert.Null(p.Description);
        Assert.Equal([], p.ImageUrls!);
        Assert.Null(p.ThumbnailUrl);
        Assert.True(p.IsActive);
    }

    [Fact]
    public Task PRD_CREATE_03_zero_price_returns_400() => RejectsAsync([("price", 0m)], "price");

    [Fact]
    public Task PRD_CREATE_04_price_with_3_decimals_returns_400() => RejectsAsync([("price", 10.999m)], "price");

    [Fact]
    public Task PRD_CREATE_05_negative_stock_returns_400() => RejectsAsync([("stock", -1)], "stock");

    [Fact]
    public Task PRD_CREATE_06_zero_specs_return_400()
        => RejectsAsync([("ramGb", 0), ("storageGb", 0), ("screenInches", 0m)], "ramGb", "storageGb", "screenInches");

    [Fact]
    public Task PRD_CREATE_07_blank_required_strings_return_400()
        => RejectsAsync([("sku", " "), ("name", " "), ("cpu", " ")], "sku", "name", "cpu");

    [Fact]
    public Task PRD_CREATE_08_name_over_200_chars_returns_400() => RejectsAsync([("name", new string('a', 201))], "name");

    [Fact]
    public Task PRD_CREATE_09_unknown_brand_returns_400() => RejectsAsync([("brandId", 999)], "brandId");

    [Fact]
    public Task PRD_CREATE_10_unknown_category_returns_400() => RejectsAsync([("categoryId", 999)], "categoryId");

    [Fact]
    public Task PRD_CREATE_11_more_than_10_images_returns_400()
        => RejectsAsync([("imageUrls", Enumerable.Range(1, 11).Select(i => $"https://cdn.example.com/{i}.jpg").ToArray())], "imageUrls");

    [Fact]
    public async Task PRD_CREATE_12_non_http_image_urls_return_400()
    {
        await RejectsAsync([("imageUrls", new[] { "not-a-url" })], "imageUrls");
        await RejectsAsync([("imageUrls", new[] { "ftp://x.com/a.jpg" })], "imageUrls");
    }

    [Fact]
    public async Task PRD_CREATE_13_duplicate_sku_any_case_returns_409()
    {
        await CreateAsync(("sku", "G614JV"));

        var response = await PostAsync(await BodyAsync(("sku", "g614jv")));

        await AssertConflictAsync(response);
        Assert.Equal(1, await ProductCountAsync());
    }

    [Fact]
    public async Task PRD_CREATE_14_duplicate_slug_returns_409()
    {
        await CreateAsync(("name", "ROG"), ("sku", "A-B"));

        var response = await PostAsync(await BodyAsync(("name", "ROG"), ("sku", "A B")));

        await AssertConflictAsync(response);
        Assert.Equal(1, await ProductCountAsync());
    }

    [Fact]
    public async Task PRD_CREATE_15_without_token_returns_401()
    {
        var response = await PostAsync(await BodyAsync(), token: null);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal(0, await ProductCountAsync());
    }

    [Fact]
    public async Task PRD_CREATE_16_as_customer_returns_403()
    {
        var response = await PostAsync(await BodyAsync(), "customer");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal(0, await ProductCountAsync());
    }

    private async Task RejectsAsync((string, object?)[] overrides, params string[] fields)
    {
        var response = await PostAsync(await BodyAsync(overrides));

        await RegisterTests.AssertValidationErrorAsync(response, fields);
        Assert.Equal(0, await ProductCountAsync());
    }

    [Fact]
    public Task PRD_CREATE_17_price_with_decimals_returns_400() => RejectsAsync([("price", 1000.5m)], "price");

    [Fact]
    public async Task PRD_CREATE_18_new_product_has_no_sale()
    {
        var p = await CreateAsync(("price", 2000m));

        Assert.Equal(2000m, p.FinalPrice);
        Assert.Null(p.DiscountPercent);
        Assert.Equal(new Sale(false, null, null, null), p.Sale);
    }
}
