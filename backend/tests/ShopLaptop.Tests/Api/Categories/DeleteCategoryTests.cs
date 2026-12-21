using ShopLaptop.Tests.Api.Catalog;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Categories;

// Acceptance criteria CAT-DELETE-* from docs/api/categories.md. Scenarios live in NamedResourceTests.
public class DeleteCategoryTests(ApiFactory factory) : NamedResourceTests(factory, "/api/categories", "Category already exists.")
{
    [Fact]
    public Task CAT_DELETE_01_removes_the_item() => Delete_removes("Gaming");

    [Fact]
    public Task CAT_DELETE_02_unknown_id_returns_404() => Delete_unknown_returns_404();

    [Fact]
    public Task CAT_DELETE_03_without_token_returns_401() => Delete_without_token_returns_401("Gaming");

    [Fact]
    public Task CAT_DELETE_04_as_customer_returns_403() => Delete_as_customer_returns_403("Gaming");
}
