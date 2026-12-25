using System.Net;
using System.Net.Http.Json;
using ShopLaptop.Tests.Api.Products;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Favorites;

// Shared helpers for docs/api/favorites.md.
public abstract class FavoriteTestBase(ApiFactory factory) : ProductTestBase(factory)
{
    public const string FavoritesPath = "/api/favorites";
    public const string FullTitle = "Your favorites list is full.";

    // TokenAsync("customer") registers a new customer on every call, so keep the token to stay the same user.
    protected async Task<string> NewCustomerAsync() => (await TokenAsync("customer"))!;

    protected Task<HttpResponseMessage> PutFavoriteAsync(int productId, string? token)
        => SendAsync(HttpMethod.Put, $"{FavoritesPath}/{productId}", token);

    protected Task<HttpResponseMessage> DeleteFavoriteAsync(int productId, string? token)
        => SendAsync(HttpMethod.Delete, $"{FavoritesPath}/{productId}", token);

    protected async Task SaveAsync(string token, params int[] productIds)
    {
        foreach (var id in productIds)
            Assert.Equal(HttpStatusCode.NoContent, (await PutFavoriteAsync(id, token)).StatusCode);
    }

    protected async Task<ProductPage> FavoritesAsync(string token, string query = "")
    {
        var response = await GetAsync(FavoritesPath + query, token);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<ProductPage>())!;
    }

    protected async Task AssertFavoritesAsync(string token, params int[] productIds)
    {
        var page = await FavoritesAsync(token);
        Assert.Equal(productIds, page.Items.Select(p => p.Id));
        Assert.Equal(productIds.Length, page.TotalCount);
    }

    protected async Task HideProductAsync(int id)
        => Assert.Equal(HttpStatusCode.NoContent, (await DeleteAsync(id)).StatusCode);

    // Replaces the product with a fresh valid body, which makes it active again.
    protected async Task ShowProductAsync(int id)
        => Assert.Equal(HttpStatusCode.OK, (await PutAsync(id, await BodyAsync())).StatusCode);

    // A customer with 100 favorites, the most allowed.
    protected async Task<(string Token, int[] ProductIds)> FullListAsync()
    {
        var token = await NewCustomerAsync();
        var ids = new int[100];
        for (var i = 0; i < ids.Length; i++) ids[i] = (await CreateAsync()).Id;
        await SaveAsync(token, ids);
        return (token, ids);
    }
}
