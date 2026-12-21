using ShopLaptop.Tests.Api.Catalog;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Categories;

// Acceptance criteria CAT-CREATE-* from docs/api/categories.md. Scenarios live in NamedResourceTests.
public class CreateCategoryTests(ApiFactory factory) : NamedResourceTests(factory, "/api/categories", "Category already exists.")
{
    [Fact]
    public Task CAT_CREATE_01_returns_201_with_slug_and_location() => Create_returns_201_with_location("Business Laptop", "business-laptop");

    [Fact]
    public Task CAT_CREATE_02_trims_name_and_slugifies() => Create_stores("  Gaming  Pro! ", "Gaming  Pro!", "gaming-pro");

    [Fact]
    public Task CAT_CREATE_03_slug_strips_vietnamese_diacritics() => Create_stores("Văn phòng Đồ họa", "Văn phòng Đồ họa", "van-phong-do-hoa");

    [Fact]
    public Task CAT_CREATE_04_blank_name_returns_400() => Create_rejects_name("   ");

    [Fact]
    public Task CAT_CREATE_05_name_over_100_chars_returns_400() => Create_rejects_name(new string('a', 101));

    [Fact]
    public Task CAT_CREATE_06_name_with_empty_slug_returns_400() => Create_rejects_name("!!!");

    [Fact]
    public Task CAT_CREATE_07_duplicate_name_any_case_returns_409() => Create_conflicts("Gaming", "GAMING");

    [Fact]
    public Task CAT_CREATE_08_duplicate_slug_returns_409() => Create_conflicts("Office", "OFFICE!");

    [Fact]
    public Task CAT_CREATE_09_without_token_returns_401() => Create_without_token_returns_401("Gaming");

    [Fact]
    public Task CAT_CREATE_10_as_customer_returns_403() => Create_as_customer_returns_403("Gaming");
}
