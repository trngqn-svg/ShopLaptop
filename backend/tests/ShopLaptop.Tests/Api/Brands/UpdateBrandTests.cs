using ShopLaptop.Tests.Api.Catalog;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Brands;

// Acceptance criteria BRD-UPDATE-* from docs/api/brands.md. Scenarios live in NamedResourceTests.
public class UpdateBrandTests(ApiFactory factory) : NamedResourceTests(factory, "/api/brands", "Brand already exists.")
{
    [Fact]
    public Task BRD_UPDATE_01_renames_and_regenerates_slug() => Update_renames("Dell", "Dell Alienware", "dell-alienware");

    [Fact]
    public Task BRD_UPDATE_02_renaming_to_itself_is_not_a_conflict() => Update_renames("dell", "Dell", "dell");

    [Fact]
    public Task BRD_UPDATE_03_name_of_another_returns_409() => Update_conflicts("Dell", "Asus", "asus");

    [Fact]
    public Task BRD_UPDATE_04_unknown_id_returns_404() => Update_unknown_returns_404("Dell");

    [Fact]
    public Task BRD_UPDATE_05_empty_name_returns_400() => Update_rejects_name("Dell", "");

    [Fact]
    public Task BRD_UPDATE_06_without_token_returns_401() => Update_without_token_returns_401("Dell");

    [Fact]
    public Task BRD_UPDATE_07_as_customer_returns_403() => Update_as_customer_returns_403("Dell");
}
