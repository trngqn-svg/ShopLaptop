using ShopLaptop.Tests.Api.Catalog;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Brands;

// Acceptance criteria BRD-GET-* from docs/api/brands.md. Scenarios live in NamedResourceTests.
public class GetBrandTests(ApiFactory factory) : NamedResourceTests(factory, "/api/brands", "Brand already exists.")
{
    [Fact]
    public Task BRD_GET_01_returns_the_item_without_token() => Get_returns_item("Dell");

    [Fact]
    public Task BRD_GET_02_unknown_id_returns_404() => Get_unknown_returns_404();
}
