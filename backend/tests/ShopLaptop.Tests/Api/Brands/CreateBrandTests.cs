using ShopLaptop.Tests.Api.Catalog;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Brands;

// Acceptance criteria BRD-CREATE-* from docs/api/brands.md. Scenarios live in NamedResourceTests.
public class CreateBrandTests(ApiFactory factory) : NamedResourceTests(factory, "/api/brands", "Brand already exists.")
{
    [Fact]
    public Task BRD_CREATE_01_returns_201_with_slug_and_location() => Create_returns_201_with_location("Dell Technologies", "dell-technologies");

    [Fact]
    public Task BRD_CREATE_02_trims_name_and_slugifies() => Create_stores("  Lenovo  Legion! ", "Lenovo  Legion!", "lenovo-legion");

    [Fact]
    public Task BRD_CREATE_03_slug_strips_vietnamese_diacritics() => Create_stores("Điện Máy Xanh", "Điện Máy Xanh", "dien-may-xanh");

    [Fact]
    public Task BRD_CREATE_04_blank_name_returns_400() => Create_rejects_name("   ");

    [Fact]
    public Task BRD_CREATE_05_name_over_100_chars_returns_400() => Create_rejects_name(new string('a', 101));

    [Fact]
    public Task BRD_CREATE_06_name_with_empty_slug_returns_400() => Create_rejects_name("!!!");

    [Fact]
    public Task BRD_CREATE_07_duplicate_name_any_case_returns_409() => Create_conflicts("Dell", "DELL");

    [Fact]
    public Task BRD_CREATE_08_duplicate_slug_returns_409() => Create_conflicts("Acer", "ACER!");

    [Fact]
    public Task BRD_CREATE_09_without_token_returns_401() => Create_without_token_returns_401("Dell");

    [Fact]
    public Task BRD_CREATE_10_as_customer_returns_403() => Create_as_customer_returns_403("Dell");
}
