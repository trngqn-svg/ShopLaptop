using ShopLaptop.Tests.Api.Catalog;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Brands;

// Acceptance criteria BRD-DELETE-* from docs/api/brands.md. Scenarios live in NamedResourceTests.
public class DeleteBrandTests(ApiFactory factory) : NamedResourceTests(factory, "/api/brands", "Brand already exists.")
{
    [Fact]
    public Task BRD_DELETE_01_removes_the_item() => Delete_removes("Dell");

    [Fact]
    public Task BRD_DELETE_02_unknown_id_returns_404() => Delete_unknown_returns_404();

    [Fact]
    public Task BRD_DELETE_03_without_token_returns_401() => Delete_without_token_returns_401("Dell");

    [Fact]
    public Task BRD_DELETE_04_as_customer_returns_403() => Delete_as_customer_returns_403("Dell");

    [Fact]
    public Task BRD_DELETE_05_in_use_by_a_product_returns_409() => Delete_in_use_returns_409("Dell", "brandId", "/api/categories", "categoryId", "Brand is still used by products.");
}
