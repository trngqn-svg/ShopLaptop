using ShopLaptop.Tests.Api.Catalog;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Brands;

// Acceptance criteria BRD-LIST-* from docs/api/brands.md. Scenarios live in NamedResourceTests.
public class ListBrandsTests(ApiFactory factory) : NamedResourceTests(factory, "/api/brands", "Brand already exists.")
{
    [Fact]
    public Task BRD_LIST_01_is_public_and_sorted_by_name() => List_is_public_and_sorted_by_name(["dell", "Asus", "Lenovo"], ["Asus", "dell", "Lenovo"]);

    [Fact]
    public Task BRD_LIST_02_pages() => List_pages(["Lenovo", "Acer", "HP", "Dell", "Asus"], ["Dell", "HP"]);

    [Fact]
    public Task BRD_LIST_03_empty_returns_empty_page() => List_empty();

    [Fact]
    public Task BRD_LIST_04_page_size_over_100_returns_400() => List_rejects("?pageSize=101", "pageSize");

    [Fact]
    public Task BRD_LIST_05_page_0_returns_400() => List_rejects("?page=0", "page");
}
