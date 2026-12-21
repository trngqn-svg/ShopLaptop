using ShopLaptop.Tests.Api.Catalog;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Categories;

// Acceptance criteria CAT-GET-* from docs/api/categories.md. Scenarios live in NamedResourceTests.
public class GetCategoryTests(ApiFactory factory) : NamedResourceTests(factory, "/api/categories", "Category already exists.")
{
    [Fact]
    public Task CAT_GET_01_returns_the_item_without_token() => Get_returns_item("Gaming");

    [Fact]
    public Task CAT_GET_02_unknown_id_returns_404() => Get_unknown_returns_404();
}
