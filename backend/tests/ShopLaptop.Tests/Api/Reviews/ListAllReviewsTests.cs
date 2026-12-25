using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Reviews;

// Acceptance criteria REV-ADMIN-* from docs/api/reviews.md.
public class ListAllReviewsTests(ApiFactory factory) : ReviewTestBase(factory)
{
    private async Task<(int P1, int Shown, int Hidden)> SetUpAsync()
    {
        var p1 = await CreateAsync();
        var p2 = await CreateAsync(("name", "Second Laptop"));
        var (_, shown) = await ReviewByAsync("Ann", p1.Id, 5);
        var (_, hidden) = await ReviewByAsync("Bob", p2.Id, 1);
        var (cat, _) = await ReviewByAsync("Cat", p1.Id, 2);
        await HideAsync(hidden.Id);
        await DeleteOwnAsync(cat, p1.Id);
        return (p1.Id, shown.Id, hidden.Id);
    }

    [Fact]
    public async Task REV_ADMIN_01_lists_public_and_hidden_but_not_deleted()
    {
        var (_, shown, hidden) = await SetUpAsync();

        var page = await AllReviewsAsync();

        Assert.Equal([hidden, shown], page.Items.Select(r => r.Id));
        Assert.Equal(2, page.TotalCount);
        Assert.Equal("Second Laptop", page.Items[0].ProductName);
        Assert.StartsWith("second-laptop", page.Items[0].ProductSlug);
    }

    [Fact]
    public async Task REV_ADMIN_02_filters()
    {
        var (p1, shown, hidden) = await SetUpAsync();

        Assert.Equal([hidden], (await AllReviewsAsync("?isHidden=true")).Items.Select(r => r.Id));
        Assert.Equal([shown], (await AllReviewsAsync("?isHidden=false")).Items.Select(r => r.Id));
        Assert.Equal([shown], (await AllReviewsAsync($"?productId={p1}")).Items.Select(r => r.Id));
    }

    [Fact]
    public async Task REV_ADMIN_03_requires_admin_and_valid_paging()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await GetAsync("/api/reviews")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await GetAsync("/api/reviews", "customer")).StatusCode);
        await RegisterTests.AssertValidationErrorAsync(await GetAsync("/api/reviews?pageSize=101", "admin"), "pageSize");
    }
}
