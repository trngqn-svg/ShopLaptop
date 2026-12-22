using System.Net;
using System.Net.Http.Json;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Products;

// Acceptance criteria PRD-STOCK-* from docs/api/products.md.
public class UpdateProductStockTests(ApiFactory factory) : ProductTestBase(factory)
{
    [Fact]
    public async Task PRD_STOCK_01_sets_stock_and_touches_updated_at()
    {
        var created = await CreateAsync(("stock", 12));

        var response = await PutStockAsync(created.Id, new { stock = 25 });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var p = (await response.Content.ReadFromJsonAsync<Product>())!;
        Assert.Equal(25, p.Stock);
        Assert.True(p.UpdatedAt > created.UpdatedAt);
        Assert.Equal(created with { Stock = 25, UpdatedAt = p.UpdatedAt, ImageUrls = null }, p with { ImageUrls = null });
        Assert.Equal(25, (await GetProductAsync(created.Id)).Stock);
    }

    [Fact]
    public async Task PRD_STOCK_02_zero_is_allowed()
    {
        var created = await CreateAsync();

        var response = await PutStockAsync(created.Id, new { stock = 0 });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(0, (await response.Content.ReadFromJsonAsync<Product>())!.Stock);
    }

    [Fact]
    public async Task PRD_STOCK_03_negative_returns_400_and_keeps_stock()
    {
        var created = await CreateAsync(("stock", 12));

        var response = await PutStockAsync(created.Id, new { stock = -1 });

        await RegisterTests.AssertValidationErrorAsync(response, "stock");
        Assert.Equal(12, (await GetProductAsync(created.Id)).Stock);
    }

    [Fact]
    public async Task PRD_STOCK_04_unknown_id_returns_404()
        => Assert.Equal(HttpStatusCode.NotFound, (await PutStockAsync(999, new { stock = 5 })).StatusCode);

    [Fact]
    public async Task PRD_STOCK_05_without_token_returns_401()
    {
        var created = await CreateAsync();

        Assert.Equal(HttpStatusCode.Unauthorized, (await PutStockAsync(created.Id, new { stock = 5 }, token: null)).StatusCode);
    }

    [Fact]
    public async Task PRD_STOCK_06_as_customer_returns_403()
    {
        var created = await CreateAsync();

        Assert.Equal(HttpStatusCode.Forbidden, (await PutStockAsync(created.Id, new { stock = 5 }, "customer")).StatusCode);
    }
}
