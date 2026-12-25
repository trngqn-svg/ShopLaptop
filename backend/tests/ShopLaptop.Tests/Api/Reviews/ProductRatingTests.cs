using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Reviews;

// Acceptance criteria PRD-LIST-28 and PRD-GET-05 from docs/api/products.md. They live here because they need reviews.
public class ProductRatingTests(ApiFactory factory) : ReviewTestBase(factory)
{
    [Fact]
    public async Task PRD_LIST_28_list_shows_rating_of_public_reviews()
    {
        var p1 = await CreateAsync();
        var p2 = await CreateAsync();
        await ReviewByAsync("Ann", p1.Id, 5);
        await ReviewByAsync("Bob", p1.Id, 4);
        await ReviewByAsync("Cat", p1.Id, 4);
        var (_, hidden) = await ReviewByAsync("Dan", p1.Id, 1);
        var (eve, _) = await ReviewByAsync("Eve", p1.Id, 1);
        await HideAsync(hidden.Id);
        await DeleteOwnAsync(eve, p1.Id);

        var items = (await ListAsync()).Items;

        var rated = items.Single(p => p.Id == p1.Id);
        Assert.Equal((4.3m, 3), (rated.AverageRating, rated.ReviewCount));
        var unrated = items.Single(p => p.Id == p2.Id);
        Assert.Equal((null, 0), (unrated.AverageRating, unrated.ReviewCount));
    }

    [Fact]
    public async Task PRD_GET_05_detail_rating_follows_deletes()
    {
        var product = await CreateAsync();
        await ReviewByAsync("Ann", product.Id, 5);
        var (bob, _) = await ReviewByAsync("Bob", product.Id, 4);

        var before = await GetProductAsync(product.Id, token: null);
        await DeleteOwnAsync(bob, product.Id);
        var after = await GetProductAsync(product.Id, token: null);

        Assert.Equal((4.5m, 2), (before.AverageRating, before.ReviewCount));
        Assert.Equal((5m, 1), (after.AverageRating, after.ReviewCount));
    }
}
