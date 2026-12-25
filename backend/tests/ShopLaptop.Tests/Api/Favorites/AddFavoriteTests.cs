using System.Net;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Favorites;

// Acceptance criteria FAV-ADD-* from docs/api/favorites.md.
public class AddFavoriteTests(ApiFactory factory) : FavoriteTestBase(factory)
{
    [Fact]
    public async Task FAV_ADD_01_saves_a_product()
    {
        var a = await NewCustomerAsync();
        var product = await CreateAsync();

        Assert.Equal(HttpStatusCode.NoContent, (await PutFavoriteAsync(product.Id, a)).StatusCode);
        await AssertFavoritesAsync(a, product.Id);
    }

    [Fact]
    public async Task FAV_ADD_02_saving_again_keeps_the_order()
    {
        var a = await NewCustomerAsync();
        var (p1, p2) = (await CreateAsync(), await CreateAsync());

        await SaveAsync(a, p1.Id, p2.Id, p1.Id);

        await AssertFavoritesAsync(a, p2.Id, p1.Id);
    }

    [Fact]
    public async Task FAV_ADD_03_two_adds_at_once_store_one()
    {
        var a = await NewCustomerAsync();
        var product = await CreateAsync();

        var responses = await Task.WhenAll(PutFavoriteAsync(product.Id, a), PutFavoriteAsync(product.Id, a));

        Assert.All(responses, r => Assert.Equal(HttpStatusCode.NoContent, r.StatusCode));
        await AssertFavoritesAsync(a, product.Id);
    }

    [Fact]
    public async Task FAV_ADD_04_unknown_or_inactive_product_returns_404()
    {
        var a = await NewCustomerAsync();
        var inactive = await CreateAsync(("isActive", false));

        Assert.Equal(HttpStatusCode.NotFound, (await PutFavoriteAsync(999, a)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await PutFavoriteAsync(inactive.Id, a)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await PutFavoriteAsync(inactive.Id, await TokenAsync("admin"))).StatusCode);

        await ShowProductAsync(inactive.Id);
        await AssertFavoritesAsync(a);
    }

    [Fact]
    public async Task FAV_ADD_05_full_list_returns_409_except_for_saved_products()
    {
        var (a, ids) = await FullListAsync();
        var extra = await CreateAsync();

        await AssertConflictAsync(await PutFavoriteAsync(extra.Id, a), FullTitle);
        Assert.Equal(100, (await FavoritesAsync(a)).TotalCount);
        Assert.Equal(HttpStatusCode.NoContent, (await PutFavoriteAsync(ids[0], a)).StatusCode);
    }

    [Fact]
    public async Task FAV_ADD_06_hidden_products_do_not_count_towards_the_limit()
    {
        var (a, ids) = await FullListAsync();
        var extra = await CreateAsync();

        await HideProductAsync(ids[0]);

        Assert.Equal(HttpStatusCode.NoContent, (await PutFavoriteAsync(extra.Id, a)).StatusCode);
    }

    [Fact]
    public async Task FAV_ADD_07_without_token_returns_401()
        => Assert.Equal(HttpStatusCode.Unauthorized, (await PutFavoriteAsync((await CreateAsync()).Id, null)).StatusCode);
}
