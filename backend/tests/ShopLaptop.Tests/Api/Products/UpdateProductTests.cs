using System.Net;
using System.Net.Http.Json;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Products;

// Acceptance criteria PRD-UPDATE-* from docs/api/products.md.
public class UpdateProductTests(ApiFactory factory) : ProductTestBase(factory)
{
    [Fact]
    public async Task PRD_UPDATE_01_replaces_fields_and_images_but_not_stock()
    {
        var created = await CreateAsync(("sku", "G614JV"), ("stock", 12),
            ("imageUrls", new[] { "https://cdn.example.com/1.jpg", "https://cdn.example.com/2.jpg" }));
        var body = await BodyAsync(("sku", "G614JV"), ("name", "ROG Strix G18"), ("price", 1999.00m), ("stock", 0),
            ("imageUrls", new[] { "https://cdn.example.com/new.jpg" }));

        var response = await PutAsync(created.Id, body);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var p = (await response.Content.ReadFromJsonAsync<Product>())!;
        Assert.Equal("ROG Strix G18", p.Name);
        Assert.Equal(1999.00m, p.Price);
        Assert.Equal(["https://cdn.example.com/new.jpg"], p.ImageUrls!);
        Assert.Equal("rog-strix-g18-g614jv", p.Slug);
        Assert.Equal(12, p.Stock);
        Assert.True(p.UpdatedAt > p.CreatedAt);
        Assert.Equal(p with { ImageUrls = null }, (await GetProductAsync(created.Id)) with { ImageUrls = null });
    }

    [Fact]
    public async Task PRD_UPDATE_02_own_sku_in_other_case_is_not_a_conflict()
    {
        var created = await CreateAsync(("sku", "G614JV"));

        var response = await PutAsync(created.Id, await BodyAsync(("sku", "g614jv")));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task PRD_UPDATE_03_sku_of_another_product_returns_409()
    {
        var aaa = await CreateAsync(("sku", "AAA"));
        await CreateAsync(("sku", "BBB"));

        var response = await PutAsync(aaa.Id, await BodyAsync(("sku", "bbb")));

        await AssertConflictAsync(response);
        Assert.Equal("AAA", (await GetProductAsync(aaa.Id)).Sku);
    }

    [Fact]
    public async Task PRD_UPDATE_04_reactivates_inactive_product()
    {
        var created = await CreateAsync(("sku", "X1"), ("isActive", false));

        var response = await PutAsync(created.Id, await BodyAsync(("sku", "X1"), ("isActive", true)));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True((await response.Content.ReadFromJsonAsync<Product>())!.IsActive);
        Assert.Contains(created.Id, (await ListAsync()).Items.Select(p => p.Id));
    }

    [Fact]
    public async Task PRD_UPDATE_05_invalid_price_returns_400_and_changes_nothing()
    {
        var created = await CreateAsync();

        var response = await PutAsync(created.Id, await BodyAsync(("price", -5m)));

        await RegisterTests.AssertValidationErrorAsync(response, "price");
        Assert.Equal(created with { ImageUrls = null }, (await GetProductAsync(created.Id)) with { ImageUrls = null });
    }

    [Fact]
    public async Task PRD_UPDATE_06_unknown_id_returns_404()
        => Assert.Equal(HttpStatusCode.NotFound, (await PutAsync(999, await BodyAsync())).StatusCode);

    [Fact]
    public async Task PRD_UPDATE_07_without_token_returns_401()
    {
        var created = await CreateAsync();

        Assert.Equal(HttpStatusCode.Unauthorized, (await PutAsync(created.Id, await BodyAsync(), token: null)).StatusCode);
    }

    [Fact]
    public async Task PRD_UPDATE_08_as_customer_returns_403()
    {
        var created = await CreateAsync();

        Assert.Equal(HttpStatusCode.Forbidden, (await PutAsync(created.Id, await BodyAsync(), "customer")).StatusCode);
    }

    [Fact]
    public async Task PRD_UPDATE_09_keeps_the_sale()
    {
        var created = await CreateAsync(("price", 2000m));
        var onSale = await SetSaleAsync(created.Id, 1700m, endsAt: DateTime.UtcNow.Date.AddDays(1));

        var response = await PutAsync(created.Id, await BodyAsync(("name", "Renamed"), ("price", 2000m)));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var p = (await response.Content.ReadFromJsonAsync<Product>())!;
        Assert.Equal("Renamed", p.Name);
        Assert.Equal(onSale.Sale, p.Sale);
        Assert.Equal(1700m, p.FinalPrice);
    }

    [Fact]
    public async Task PRD_UPDATE_10_price_not_above_enabled_sale_price_returns_400()
    {
        var created = await CreateAsync(("price", 2000m));
        await SetSaleAsync(created.Id, 900m);

        var response = await PutAsync(created.Id, await BodyAsync(("price", 900m)));

        await RegisterTests.AssertValidationErrorAsync(response, "price");
        Assert.Equal(2000m, (await GetProductAsync(created.Id)).Price);
    }

    [Fact]
    public async Task PRD_UPDATE_11_disabled_sale_does_not_limit_the_price()
    {
        var created = await CreateAsync(("price", 2000m));
        await SetSaleAsync(created.Id, 900m, isEnabled: false);

        var response = await PutAsync(created.Id, await BodyAsync(("price", 800m)));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(800m, (await response.Content.ReadFromJsonAsync<Product>())!.FinalPrice);
    }
}
