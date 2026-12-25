using System.Net;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Favorites;

// Acceptance criteria FAV-REMOVE-* from docs/api/favorites.md.
public class RemoveFavoriteTests(ApiFactory factory) : FavoriteTestBase(factory)
{
    [Fact]
    public async Task FAV_REMOVE_01_removes_from_the_callers_list_only()
    {
        var (a, b) = (await NewCustomerAsync(), await NewCustomerAsync());
        var product = await CreateAsync();
        await SaveAsync(a, product.Id);
        await SaveAsync(b, product.Id);

        Assert.Equal(HttpStatusCode.NoContent, (await DeleteFavoriteAsync(product.Id, a)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await DeleteFavoriteAsync(product.Id, a)).StatusCode);

        await AssertFavoritesAsync(a);
        await AssertFavoritesAsync(b, product.Id);
    }

    [Fact]
    public async Task FAV_REMOVE_02_unknown_product_returns_204()
        => Assert.Equal(HttpStatusCode.NoContent, (await DeleteFavoriteAsync(999, await NewCustomerAsync())).StatusCode);

    [Fact]
    public async Task FAV_REMOVE_03_hidden_product_can_be_removed_for_good()
    {
        var a = await NewCustomerAsync();
        var product = await CreateAsync();
        await SaveAsync(a, product.Id);
        await HideProductAsync(product.Id);

        Assert.Equal(HttpStatusCode.NoContent, (await DeleteFavoriteAsync(product.Id, a)).StatusCode);

        await ShowProductAsync(product.Id);
        await AssertFavoritesAsync(a);
    }

    [Fact]
    public async Task FAV_REMOVE_04_without_token_returns_401()
    {
        var a = await NewCustomerAsync();
        var product = await CreateAsync();
        await SaveAsync(a, product.Id);

        Assert.Equal(HttpStatusCode.Unauthorized, (await DeleteFavoriteAsync(product.Id, null)).StatusCode);
        await AssertFavoritesAsync(a, product.Id);
    }
}
