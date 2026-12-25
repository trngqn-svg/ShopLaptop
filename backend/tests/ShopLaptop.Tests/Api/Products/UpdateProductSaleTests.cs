using System.Net;
using System.Net.Http.Json;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Products;

// Acceptance criteria PRD-SALE-* from docs/api/products.md.
public class UpdateProductSaleTests(ApiFactory factory) : ProductTestBase(factory)
{
    private Task<Product> CreatePricedAsync() => CreateAsync(("price", 2000m));

    private static void AssertNotOnSale(Product p)
    {
        Assert.Equal(p.Price, p.FinalPrice);
        Assert.Null(p.DiscountPercent);
    }

    [Fact]
    public async Task PRD_SALE_01_enables_a_sale_without_dates()
    {
        var created = await CreatePricedAsync();

        var response = await PutSaleAsync(created.Id, new { isEnabled = true, salePrice = 1700 });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var p = (await response.Content.ReadFromJsonAsync<Product>())!;
        Assert.Equal((2000m, 1700m, 15), (p.Price, p.FinalPrice, p.DiscountPercent));
        Assert.Equal(new Sale(true, 1700m, null, null), p.Sale);
        Assert.True(p.UpdatedAt > created.UpdatedAt);
        var seen = await GetProductAsync(created.Id, token: null);
        Assert.Equal((2000m, 1700m, 15), (seen.Price, seen.FinalPrice, seen.DiscountPercent));
    }

    [Fact]
    public async Task PRD_SALE_02_disabling_restores_the_price_and_keeps_settings()
    {
        var created = await CreatePricedAsync();
        await SetSaleAsync(created.Id, 1700m);

        var p = await SetSaleAsync(created.Id, 1700m, isEnabled: false);

        AssertNotOnSale(p);
        Assert.Equal(new Sale(false, 1700m, null, null), p.Sale);
    }

    [Fact]
    public async Task PRD_SALE_03_is_active_between_start_and_end()
    {
        var created = await CreatePricedAsync();

        var p = await SetSaleAsync(created.Id, 1700m, startsAt: DateTime.UtcNow.AddDays(-1), endsAt: DateTime.UtcNow.AddDays(1));

        Assert.Equal(1700m, p.FinalPrice);
        Assert.Equal(15, p.DiscountPercent);
    }

    [Fact]
    public async Task PRD_SALE_04_is_not_active_before_start()
    {
        var created = await CreatePricedAsync();

        AssertNotOnSale(await SetSaleAsync(created.Id, 1700m, startsAt: DateTime.UtcNow.AddDays(1)));
    }

    [Fact]
    public async Task PRD_SALE_05_is_not_active_after_end()
    {
        var created = await CreatePricedAsync();

        AssertNotOnSale(await SetSaleAsync(created.Id, 1700m, endsAt: DateTime.UtcNow.AddDays(-1)));
    }

    [Fact]
    public async Task PRD_SALE_06_ends_by_itself()
    {
        var created = await CreatePricedAsync();
        var endsAt = DateTime.UtcNow.AddSeconds(2);

        await SetSaleAsync(created.Id, 1700m, endsAt: endsAt);
        Assert.Equal(1700m, (await GetProductAsync(created.Id, token: null)).FinalPrice);
        var left = endsAt - DateTime.UtcNow;
        if (left > TimeSpan.Zero) await Task.Delay(left + TimeSpan.FromMilliseconds(100));

        AssertNotOnSale(await GetProductAsync(created.Id, token: null));
    }

    [Fact]
    public async Task PRD_SALE_07_only_admin_sees_the_settings()
    {
        var created = await CreatePricedAsync();
        var sale = (await SetSaleAsync(created.Id, 1700m, startsAt: DateTime.UtcNow.Date.AddDays(1))).Sale;
        Assert.NotNull(sale);

        foreach (var url in new[] { $"{Path}/{created.Id}", $"{Path}/by-slug/{created.Slug}" })
        {
            Assert.Null((await ReadAsync(url, null)).Sale);
            Assert.Null((await ReadAsync(url, "customer")).Sale);
            Assert.Equal(sale, (await ReadAsync(url, "admin")).Sale);
        }

        async Task<Product> ReadAsync(string url, string? token)
        {
            var response = await GetAsync(url, token);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            return (await response.Content.ReadFromJsonAsync<Product>())!;
        }
    }

    [Fact]
    public async Task PRD_SALE_08_invalid_sale_price_returns_400_and_changes_nothing()
    {
        var created = await CreatePricedAsync();

        foreach (var salePrice in new decimal?[] { null, 0m, 1000.5m, 2000m })
            await RegisterTests.AssertValidationErrorAsync(await PutSaleAsync(created.Id, new { isEnabled = true, salePrice }), "salePrice");

        Assert.Equal(new Sale(false, null, null, null), (await GetProductAsync(created.Id)).Sale);
    }

    [Fact]
    public async Task PRD_SALE_09_end_not_after_start_returns_400()
    {
        var created = await CreatePricedAsync();
        var at = DateTime.UtcNow.AddDays(1);

        var response = await PutSaleAsync(created.Id, new { isEnabled = true, salePrice = 1700, startsAt = at, endsAt = at });

        await RegisterTests.AssertValidationErrorAsync(response, "endsAt");
    }

    [Fact]
    public async Task PRD_SALE_10_dates_need_an_offset_and_become_utc()
    {
        var created = await CreatePricedAsync();

        var ok = await PutSaleAsync(created.Id, new { isEnabled = true, salePrice = 1700, startsAt = "2026-12-25T07:00:00+07:00" });
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        var startsAt = (await ok.Content.ReadFromJsonAsync<Product>())!.Sale!.StartsAt!.Value;
        Assert.Equal(new DateTime(2026, 12, 25, 0, 0, 0, DateTimeKind.Utc), startsAt);
        Assert.Equal(DateTimeKind.Utc, startsAt.Kind);

        var bad = await PutSaleAsync(created.Id, new { isEnabled = true, salePrice = 1700, startsAt = "2026-12-25T07:00:00" });
        await RegisterTests.AssertValidationErrorAsync(bad, "startsAt");
    }

    [Fact]
    public async Task PRD_SALE_11_missing_is_enabled_returns_400()
    {
        var created = await CreatePricedAsync();

        await RegisterTests.AssertValidationErrorAsync(await PutSaleAsync(created.Id, new { salePrice = 1700 }), "isEnabled");
    }

    [Fact]
    public async Task PRD_SALE_12_unknown_id_returns_404()
        => Assert.Equal(HttpStatusCode.NotFound, (await PutSaleAsync(999, new { isEnabled = true, salePrice = 1700 })).StatusCode);

    [Fact]
    public async Task PRD_SALE_13_requires_admin()
    {
        var created = await CreatePricedAsync();
        var body = new { isEnabled = true, salePrice = 1700 };

        Assert.Equal(HttpStatusCode.Unauthorized, (await PutSaleAsync(created.Id, body, token: null)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await PutSaleAsync(created.Id, body, "customer")).StatusCode);
        Assert.Equal(new Sale(false, null, null, null), (await GetProductAsync(created.Id)).Sale);
    }
}
