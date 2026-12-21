using ShopLaptop.Tests.Api.Catalog;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Categories;

// Acceptance criteria CAT-LIST-* from docs/api/categories.md. Scenarios live in NamedResourceTests.
public class ListCategoriesTests(ApiFactory factory) : NamedResourceTests(factory, "/api/categories", "Category already exists.")
{
    [Fact]
    public Task CAT_LIST_01_is_public_and_sorted_by_name() => List_is_public_and_sorted_by_name(["office", "Gaming", "Ultrabook"], ["Gaming", "office", "Ultrabook"]);

    [Fact]
    public Task CAT_LIST_02_pages() => List_pages(["Workstation", "Gaming", "Student", "Ultrabook", "Office"], ["Student", "Ultrabook"]);

    [Fact]
    public Task CAT_LIST_03_empty_returns_empty_page() => List_empty();

    [Fact]
    public Task CAT_LIST_04_page_size_over_100_returns_400() => List_rejects("?pageSize=101", "pageSize");

    [Fact]
    public Task CAT_LIST_05_page_0_returns_400() => List_rejects("?page=0", "page");
}
