using System.Net;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Products;

// Acceptance criteria PRD-GET-* from docs/api/products.md.
public class GetProductTests(ApiFactory factory) : ProductTestBase(factory)
{
    [Fact]
    public async Task PRD_GET_01_returns_full_product_publicly()
    {
        var brand = await CreateBrandAsync("Asus");
        var category = await CreateCategoryAsync("Gaming");
        string[] images = ["https://cdn.example.com/2.jpg", "https://cdn.example.com/1.jpg"];
        var created = await CreateAsync(("brandId", brand), ("categoryId", category), ("imageUrls", images));

        var response = await GetAsync($"{Path}/{created.Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        AssertHasFields(JsonNode.Parse(await response.Content.ReadAsStringAsync()), DetailFields);
        var product = await GetProductAsync(created.Id, null);
        Assert.Equal(images, product.ImageUrls);
        Assert.Equal(new NamedRef(brand, "Asus", "asus"), product.Brand);
        Assert.Equal(new NamedRef(category, "Gaming", "gaming"), product.Category);
    }

    [Fact]
    public async Task PRD_GET_02_unknown_id_returns_404()
        => Assert.Equal(HttpStatusCode.NotFound, (await GetAsync($"{Path}/999")).StatusCode);

    [Fact]
    public async Task PRD_GET_03_inactive_is_404_for_guest_and_customer()
    {
        var product = await CreateAsync(("isActive", false));

        Assert.Equal(HttpStatusCode.NotFound, (await GetAsync($"{Path}/{product.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await GetAsync($"{Path}/{product.Id}", "customer")).StatusCode);
    }

    [Fact]
    public async Task PRD_GET_04_inactive_is_visible_to_admin()
    {
        var created = await CreateAsync(("isActive", false));

        var product = await GetProductAsync(created.Id, "admin");

        Assert.False(product.IsActive);
    }
}
