using System.Net;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Favorites;

// Acceptance criteria FAV-LIST-* from docs/api/favorites.md.
public class ListFavoritesTests(ApiFactory factory) : FavoriteTestBase(factory)
{
    [Fact]
    public async Task FAV_LIST_01_returns_only_the_callers_products_last_added_first()
    {
        var (p1, p2, p3) = (await CreateAsync(), await CreateAsync(), await CreateAsync());
        var (a, b) = (await NewCustomerAsync(), await NewCustomerAsync());
        await SaveAsync(a, p1.Id, p2.Id);
        await SaveAsync(b, p3.Id);

        await AssertFavoritesAsync(a, p2.Id, p1.Id);
        var json = JsonNode.Parse(await (await GetAsync(FavoritesPath, a)).Content.ReadAsStringAsync())!;
        foreach (var item in json["items"]!.AsArray()) AssertHasFields(item, SummaryFields);
    }

    [Fact]
    public async Task FAV_LIST_02_empty_list()
        => await AssertFavoritesAsync(await NewCustomerAsync());

    [Fact]
    public async Task FAV_LIST_03_pages()
    {
        var a = await NewCustomerAsync();
        var first = await CreateAsync();
        await SaveAsync(a, first.Id, (await CreateAsync()).Id, (await CreateAsync()).Id);

        var page = await FavoritesAsync(a, "?page=2&pageSize=2");

        Assert.Equal([first.Id], page.Items.Select(p => p.Id));
        Assert.Equal((2, 2, 3), (page.Page, page.PageSize, page.TotalCount));
    }

    [Fact]
    public async Task FAV_LIST_04_shows_the_current_price()
    {
        var a = await NewCustomerAsync();
        var product = await CreateAsync(("price", 2000m));
        await SaveAsync(a, product.Id);

        await SetSaleAsync(product.Id, 1700m);

        Assert.Equal(1700m, Assert.Single((await FavoritesAsync(a)).Items).FinalPrice);
    }

    [Fact]
    public async Task FAV_LIST_05_hidden_product_leaves_and_returns_to_its_place()
    {
        var a = await NewCustomerAsync();
        var (p1, p2) = (await CreateAsync(), await CreateAsync());
        await SaveAsync(a, p1.Id, p2.Id);

        await HideProductAsync(p1.Id);
        await AssertFavoritesAsync(a, p2.Id);

        await ShowProductAsync(p1.Id);
        await AssertFavoritesAsync(a, p2.Id, p1.Id);
    }

    [Fact]
    public async Task FAV_LIST_06_hidden_product_is_left_out_for_admins_too()
    {
        var admin = (await TokenAsync("admin"))!;
        var product = await CreateAsync();
        await SaveAsync(admin, product.Id);

        await HideProductAsync(product.Id);

        await AssertFavoritesAsync(admin);
    }

    [Fact]
    public async Task FAV_LIST_07_needs_a_token_and_valid_paging()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await GetAsync(FavoritesPath)).StatusCode);
        await RegisterTests.AssertValidationErrorAsync(await GetAsync(FavoritesPath + "?pageSize=101", "customer"), "pageSize");
    }
}
