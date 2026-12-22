using System.Net;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Products;

// Acceptance criteria PRD-DELETE-* from docs/api/products.md.
public class DeleteProductTests(ApiFactory factory) : ProductTestBase(factory)
{
    [Fact]
    public async Task PRD_DELETE_01_soft_deletes()
    {
        var created = await CreateAsync();

        var response = await DeleteAsync(created.Id);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await GetAsync($"{Path}/{created.Id}")).StatusCode);
        Assert.False((await GetProductAsync(created.Id, "admin")).IsActive);
    }

    [Fact]
    public async Task PRD_DELETE_02_already_inactive_returns_204()
    {
        var created = await CreateAsync(("isActive", false));

        Assert.Equal(HttpStatusCode.NoContent, (await DeleteAsync(created.Id)).StatusCode);
    }

    [Fact]
    public async Task PRD_DELETE_03_unknown_id_returns_404()
        => Assert.Equal(HttpStatusCode.NotFound, (await DeleteAsync(999)).StatusCode);

    [Fact]
    public async Task PRD_DELETE_04_without_token_returns_401()
    {
        var created = await CreateAsync();

        Assert.Equal(HttpStatusCode.Unauthorized, (await DeleteAsync(created.Id, token: null)).StatusCode);
        Assert.True((await GetProductAsync(created.Id)).IsActive);
    }

    [Fact]
    public async Task PRD_DELETE_05_as_customer_returns_403()
    {
        var created = await CreateAsync();

        Assert.Equal(HttpStatusCode.Forbidden, (await DeleteAsync(created.Id, "customer")).StatusCode);
        Assert.True((await GetProductAsync(created.Id)).IsActive);
    }
}
