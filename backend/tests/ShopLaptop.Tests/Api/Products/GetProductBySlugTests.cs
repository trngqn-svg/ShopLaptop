using System.Net;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Products;

// Acceptance criteria PRD-SLUG-* from docs/api/products.md.
public class GetProductBySlugTests(ApiFactory factory) : ProductTestBase(factory)
{
    [Fact]
    public async Task PRD_SLUG_01_returns_same_body_as_get_by_id()
    {
        var product = await CreateAsync();

        var bySlug = await GetAsync($"{Path}/by-slug/{product.Slug}");

        Assert.Equal(HttpStatusCode.OK, bySlug.StatusCode);
        var byId = await GetAsync($"{Path}/{product.Id}");
        AssertSameJson(await byId.Content.ReadAsStringAsync(), await bySlug.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task PRD_SLUG_02_unknown_slug_returns_404()
        => Assert.Equal(HttpStatusCode.NotFound, (await GetAsync($"{Path}/by-slug/no-such-product")).StatusCode);

    [Fact]
    public async Task PRD_SLUG_03_inactive_is_404_for_guest()
    {
        var product = await CreateAsync(("isActive", false));

        Assert.Equal(HttpStatusCode.NotFound, (await GetAsync($"{Path}/by-slug/{product.Slug}")).StatusCode);
    }
}
