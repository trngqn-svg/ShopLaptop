using System.Net;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Products;

// Acceptance criteria PRD-LIST-* from docs/api/products.md.
public class ListProductsTests(ApiFactory factory) : ProductTestBase(factory)
{
    [Fact]
    public async Task PRD_LIST_01_is_public_newest_first_with_default_paging()
    {
        await CreateAsync(("name", "A"));
        await CreateAsync(("name", "B"));
        await CreateAsync(("name", "C"));

        var response = await GetAsync(Path);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = JsonNode.Parse(await response.Content.ReadAsStringAsync())!;
        Assert.Equal(["C", "B", "A"], json["items"]!.AsArray().Select(i => (string)i!["name"]!));
        Assert.Equal(1, (int)json["page"]!);
        Assert.Equal(20, (int)json["pageSize"]!);
        Assert.Equal(3, (int)json["totalCount"]!);
        foreach (var item in json["items"]!.AsArray()) AssertHasFields(item, SummaryFields);
    }

    [Fact]
    public async Task PRD_LIST_02_pages_sorted_by_name()
    {
        foreach (var name in new[] { "E", "C", "A", "D", "B" }) await CreateAsync(("name", name));

        var page = await ListAsync("?page=2&pageSize=2&sort=name_asc");

        Assert.Equal(["C", "D"], page.Items.Select(p => p.Name));
        Assert.Equal(2, page.Page);
        Assert.Equal(2, page.PageSize);
        Assert.Equal(5, page.TotalCount);
    }

    [Fact]
    public async Task PRD_LIST_03_empty()
    {
        var page = await ListAsync();

        Assert.Empty(page.Items);
        Assert.Equal(0, page.TotalCount);
    }

    [Fact]
    public async Task PRD_LIST_04_hides_inactive_products_from_public()
    {
        var active = await CreateAsync();
        await CreateAsync(("isActive", false));

        var page = await ListAsync();

        Assert.Equal([active.Id], page.Items.Select(p => p.Id));
        Assert.Equal(1, page.TotalCount);
    }

    [Fact]
    public async Task PRD_LIST_05_admin_can_include_inactive()
    {
        var active = await CreateAsync();
        var inactive = await CreateAsync(("isActive", false));

        var page = await ListAsync("?includeInactive=true", "admin");

        Assert.Equal([active.Id, inactive.Id], page.Items.Select(p => p.Id).Order());
    }

    [Fact]
    public async Task PRD_LIST_06_include_inactive_without_token_returns_401()
        => Assert.Equal(HttpStatusCode.Unauthorized, (await GetAsync(Path + "?includeInactive=true")).StatusCode);

    [Fact]
    public async Task PRD_LIST_07_include_inactive_as_customer_returns_403()
        => Assert.Equal(HttpStatusCode.Forbidden, (await GetAsync(Path + "?includeInactive=true", "customer")).StatusCode);

    [Fact]
    public async Task PRD_LIST_08_q_searches_name_and_sku_case_insensitive()
    {
        var strix = await CreateAsync(("name", "ROG Strix"));
        await CreateAsync(("name", "Zenbook"));
        var bySku = await CreateAsync(("name", "Vivobook"), ("sku", "ROG-X1"));

        var page = await ListAsync("?q=rog");

        Assert.Equal([strix.Id, bySku.Id], page.Items.Select(p => p.Id).Order());
    }

    [Fact]
    public async Task PRD_LIST_09_filters_by_several_brands()
    {
        var asus = await CreateBrandAsync("Asus");
        var dell = await CreateBrandAsync("Dell");
        var lenovo = await CreateBrandAsync("Lenovo");
        var a = await CreateAsync(("brandId", asus));
        var d = await CreateAsync(("brandId", dell));
        await CreateAsync(("brandId", lenovo));

        var page = await ListAsync($"?brandId={asus}&brandId={dell}");

        Assert.Equal([a.Id, d.Id], page.Items.Select(p => p.Id).Order());
    }

    [Fact]
    public async Task PRD_LIST_10_filters_by_category()
    {
        var gaming = await CreateCategoryAsync("Gaming");
        var office = await CreateCategoryAsync("Office");
        var g = await CreateAsync(("categoryId", gaming));
        await CreateAsync(("categoryId", office));

        var page = await ListAsync($"?categoryId={gaming}");

        Assert.Equal([g.Id], page.Items.Select(p => p.Id));
    }

    [Fact]
    public async Task PRD_LIST_11_filters_by_inclusive_price_range()
    {
        await CreateAsync(("price", 500m));
        var p1000 = await CreateAsync(("price", 1000m));
        var p1500 = await CreateAsync(("price", 1500m));
        await CreateAsync(("price", 2000m));

        var page = await ListAsync("?minPrice=1000&maxPrice=1500");

        Assert.Equal([p1000.Id, p1500.Id], page.Items.Select(p => p.Id).Order());
    }

    [Fact]
    public async Task PRD_LIST_12_filters_by_cpu_substring_case_insensitive()
    {
        var i7 = await CreateAsync(("cpu", "Intel Core i7-13650HX"));
        await CreateAsync(("cpu", "Intel Core i5-12450H"));

        var page = await ListAsync("?cpu=I7");

        Assert.Equal([i7.Id], page.Items.Select(p => p.Id));
    }

    [Fact]
    public async Task PRD_LIST_13_filters_by_several_ram_sizes()
    {
        await CreateAsync(("ramGb", 8));
        var r16 = await CreateAsync(("ramGb", 16));
        var r32 = await CreateAsync(("ramGb", 32));

        var page = await ListAsync("?ramGb=16&ramGb=32");

        Assert.Equal([r16.Id, r32.Id], page.Items.Select(p => p.Id).Order());
    }

    [Fact]
    public async Task PRD_LIST_14_filters_by_storage()
    {
        await CreateAsync(("storageGb", 256));
        var s512 = await CreateAsync(("storageGb", 512));
        await CreateAsync(("storageGb", 1024));

        var page = await ListAsync("?storageGb=512");

        Assert.Equal([s512.Id], page.Items.Select(p => p.Id));
    }

    [Fact]
    public async Task PRD_LIST_15_filters_combine_with_and()
    {
        var asus = await CreateBrandAsync("Asus");
        var dell = await CreateBrandAsync("Dell");
        var match = await CreateAsync(("brandId", asus), ("ramGb", 16));
        await CreateAsync(("brandId", asus), ("ramGb", 8));
        await CreateAsync(("brandId", dell), ("ramGb", 16));

        var page = await ListAsync($"?brandId={asus}&ramGb=16");

        Assert.Equal([match.Id], page.Items.Select(p => p.Id));
    }

    [Fact]
    public async Task PRD_LIST_16_sorts_by_price_both_ways()
    {
        await CreateAsync(("price", 1500m));
        await CreateAsync(("price", 500m));
        await CreateAsync(("price", 1000m));

        Assert.Equal([500m, 1000m, 1500m], (await ListAsync("?sort=price_asc")).Items.Select(p => p.Price));
        Assert.Equal([1500m, 1000m, 500m], (await ListAsync("?sort=price_desc")).Items.Select(p => p.Price));
    }

    [Fact]
    public async Task PRD_LIST_17_thumbnail_is_first_image_or_null()
    {
        var withImages = await CreateAsync(("imageUrls", new[] { "https://cdn.example.com/1.jpg", "https://cdn.example.com/2.jpg" }));
        var noImages = await CreateAsync(("imageUrls", Array.Empty<string>()));

        var items = (await ListAsync()).Items;

        Assert.Equal("https://cdn.example.com/1.jpg", items.Single(p => p.Id == withImages.Id).ThumbnailUrl);
        Assert.Null(items.Single(p => p.Id == noImages.Id).ThumbnailUrl);
    }

    [Fact]
    public async Task PRD_LIST_18_min_price_above_max_price_returns_400()
        => await RegisterTests.AssertValidationErrorAsync(await GetAsync(Path + "?minPrice=2000&maxPrice=1000"), "minPrice");

    [Fact]
    public async Task PRD_LIST_19_unknown_sort_returns_400()
        => await RegisterTests.AssertValidationErrorAsync(await GetAsync(Path + "?sort=cheapest"), "sort");

    [Fact]
    public async Task PRD_LIST_20_page_size_over_100_returns_400()
        => await RegisterTests.AssertValidationErrorAsync(await GetAsync(Path + "?pageSize=101"), "pageSize");

    [Fact]
    public async Task PRD_LIST_21_filters_by_gpu_substring_case_insensitive()
    {
        var rtx4060 = await CreateAsync(("gpu", "NVIDIA RTX 4060"));
        await CreateAsync(("gpu", "NVIDIA RTX 4070"));
        await CreateAsync(("gpu", null));

        var page = await ListAsync("?gpu=rtx%204060");

        Assert.Equal([rtx4060.Id], page.Items.Select(p => p.Id));
    }

    [Fact]
    public async Task PRD_LIST_22_filters_by_several_gpus_and_ignores_blank()
    {
        var rtx4060 = await CreateAsync(("gpu", "NVIDIA RTX 4060"));
        var rtx4070 = await CreateAsync(("gpu", "NVIDIA RTX 4070"));
        await CreateAsync(("gpu", "NVIDIA RTX 4080"));
        await CreateAsync(("gpu", null));

        var page = await ListAsync("?gpu=RTX%204060&gpu=RTX%204070&gpu=");

        Assert.Equal([rtx4060.Id, rtx4070.Id], page.Items.Select(p => p.Id).Order());
    }

    [Fact]
    public async Task PRD_LIST_23_gpu_over_100_characters_returns_400()
        => await RegisterTests.AssertValidationErrorAsync(
            await GetAsync(Path + $"?gpu=RTX%204060&gpu={new string('x', 101)}"), "gpu");

    // P1 costs 2000 with an active sale at 900; P2 costs 1000.
    private async Task<(int P1, int P2)> CreateSalePairAsync()
    {
        var p1 = await CreateAsync(("price", 2000m));
        var p2 = await CreateAsync(("price", 1000m));
        await SetSaleAsync(p1.Id, 900m);
        return (p1.Id, p2.Id);
    }

    [Fact]
    public async Task PRD_LIST_24_shows_final_price_and_discount()
    {
        var (p1, p2) = await CreateSalePairAsync();

        var items = (await ListAsync()).Items;

        var onSale = items.Single(p => p.Id == p1);
        Assert.Equal((2000m, 900m, 55), (onSale.Price, onSale.FinalPrice, onSale.DiscountPercent));
        var regular = items.Single(p => p.Id == p2);
        Assert.Equal(1000m, regular.FinalPrice);
        Assert.Null(regular.DiscountPercent);
    }

    [Fact]
    public async Task PRD_LIST_25_price_range_uses_final_price()
    {
        var (p1, p2) = await CreateSalePairAsync();

        Assert.Equal([p1], (await ListAsync("?maxPrice=950")).Items.Select(p => p.Id));
        Assert.Equal([p2], (await ListAsync("?minPrice=950")).Items.Select(p => p.Id));
    }

    [Fact]
    public async Task PRD_LIST_26_price_sort_uses_final_price()
    {
        var (p1, p2) = await CreateSalePairAsync();

        Assert.Equal([p1, p2], (await ListAsync("?sort=price_asc")).Items.Select(p => p.Id));
        Assert.Equal([p2, p1], (await ListAsync("?sort=price_desc")).Items.Select(p => p.Id));
    }

    [Fact]
    public async Task PRD_LIST_27_on_sale_returns_active_sales_only()
    {
        var active = await CreateAsync();
        await CreateAsync();
        var disabled = await CreateAsync();
        var upcoming = await CreateAsync();
        var ended = await CreateAsync();
        await SetSaleAsync(active.Id, 900m);
        await SetSaleAsync(disabled.Id, 900m, isEnabled: false);
        await SetSaleAsync(upcoming.Id, 900m, startsAt: DateTime.UtcNow.AddDays(1));
        await SetSaleAsync(ended.Id, 900m, endsAt: DateTime.UtcNow.AddDays(-1));

        var page = await ListAsync("?onSale=true");

        Assert.Equal([active.Id], page.Items.Select(p => p.Id));
        Assert.Equal(1, page.TotalCount);
    }

    [Fact]
    public async Task PRD_LIST_29_sorts_by_discount_percentage_with_regular_prices_last()
    {
        var regular = await CreateAsync();
        var tenPercent = await CreateAsync(("price", 10000m));
        var half = await CreateAsync(("price", 1000m));
        var disabled = await CreateAsync(("price", 1000m));
        await SetSaleAsync(tenPercent.Id, 9000m);
        await SetSaleAsync(half.Id, 500m);
        await SetSaleAsync(disabled.Id, 100m, isEnabled: false);

        var page = await ListAsync("?sort=discount_desc");

        Assert.Equal([half.Id, tenPercent.Id, regular.Id, disabled.Id], page.Items.Select(p => p.Id));
    }
}
