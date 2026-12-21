using ShopLaptop.Tests.Api.Catalog;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Categories;

// Acceptance criteria CAT-UPDATE-* from docs/api/categories.md. Scenarios live in NamedResourceTests.
public class UpdateCategoryTests(ApiFactory factory) : NamedResourceTests(factory, "/api/categories", "Category already exists.")
{
    [Fact]
    public Task CAT_UPDATE_01_renames_and_regenerates_slug() => Update_renames("Gaming", "Gaming RTX", "gaming-rtx");

    [Fact]
    public Task CAT_UPDATE_02_renaming_to_itself_is_not_a_conflict() => Update_renames("gaming", "Gaming", "gaming");

    [Fact]
    public Task CAT_UPDATE_03_name_of_another_returns_409() => Update_conflicts("Gaming", "Office", "office");

    [Fact]
    public Task CAT_UPDATE_04_unknown_id_returns_404() => Update_unknown_returns_404("Gaming");

    [Fact]
    public Task CAT_UPDATE_05_empty_name_returns_400() => Update_rejects_name("Gaming", "");

    [Fact]
    public Task CAT_UPDATE_06_without_token_returns_401() => Update_without_token_returns_401("Gaming");

    [Fact]
    public Task CAT_UPDATE_07_as_customer_returns_403() => Update_as_customer_returns_403("Gaming");
}
