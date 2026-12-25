using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Reviews;

// Acceptance criteria REV-LIST-* from docs/api/reviews.md.
public class ListReviewsTests(ApiFactory factory) : ReviewTestBase(factory)
{
    [Fact]
    public async Task REV_LIST_01_is_public_newest_first_without_private_fields()
    {
        var product = await CreateAsync();
        var other = await CreateAsync();
        await ReviewByAsync("Ann", product.Id, 5);
        await ReviewByAsync("Bob", product.Id, 4);
        await ReviewByAsync("Cat", other.Id, 1);

        var response = await GetAsync(ReviewsPath(product.Id));

        var list = await ReadAsync<ReviewList>(response);
        Assert.Equal(["Bob", "Ann"], list.Items.Select(r => r.AuthorName));
        Assert.Equal(2, list.TotalCount);
        Assert.All(list.Items, r => Assert.True(r.IsVerifiedPurchase));
        foreach (var item in JsonNode.Parse(await response.Content.ReadAsStringAsync())!["items"]!.AsArray())
            AssertOnlyFields(item, PublicFields);
    }

    [Fact]
    public async Task REV_LIST_02_pages()
    {
        var product = await CreateAsync();
        var (_, oldest) = await ReviewByAsync("Ann", product.Id, 5);
        await ReviewByAsync("Bob", product.Id, 5);
        await ReviewByAsync("Cat", product.Id, 5);

        var list = await ReviewsAsync(product.Id, "?page=2&pageSize=2");

        Assert.Equal([oldest.Id], list.Items.Select(r => r.Id));
        Assert.Equal((2, 2, 3, 3), (list.Page, list.PageSize, list.TotalCount, list.ReviewCount));
    }

    [Fact]
    public async Task REV_LIST_03_without_reviews_has_null_average_and_zero_counts()
    {
        var product = await CreateAsync();

        var list = await ReviewsAsync(product.Id);

        Assert.Empty(list.Items);
        Assert.Null(list.AverageRating);
        Assert.Equal((0, 0), (list.TotalCount, list.ReviewCount));
        AssertDistribution(list, 0, 0, 0, 0, 0);
    }

    [Fact]
    public async Task REV_LIST_04_never_returns_or_counts_hidden_and_deleted_reviews()
    {
        var product = await CreateAsync();
        var (_, shown) = await ReviewByAsync("Ann", product.Id, 5);
        var (bob, hidden) = await ReviewByAsync("Bob", product.Id, 1);
        var (cat, _) = await ReviewByAsync("Cat", product.Id, 2);
        await HideAsync(hidden.Id);
        await DeleteOwnAsync(cat, product.Id);

        foreach (var (query, token) in new[] { ("", null), ("", bob.Token), ("?includeHidden=true", "admin") })
        {
            var list = await ReviewsAsync(product.Id, query, token);
            Assert.Equal([shown.Id], list.Items.Select(r => r.Id));
            Assert.Equal(1, list.TotalCount);
            Assert.Equal(5m, list.AverageRating);
            Assert.Equal(1, list.ReviewCount);
            AssertDistribution(list, 0, 0, 0, 0, 1);
        }
    }

    [Fact]
    public async Task REV_LIST_05_rating_filter_does_not_change_the_totals()
    {
        var product = await CreateAsync();
        await ReviewByAsync("Ann", product.Id, 5);
        await ReviewByAsync("Bob", product.Id, 4);
        await ReviewByAsync("Cat", product.Id, 4);

        foreach (var (query, count) in new[] { ("?rating=4", 2), ("?rating=4&rating=5", 3) })
        {
            var list = await ReviewsAsync(product.Id, query);
            Assert.Equal((count, count), (list.Items.Count, list.TotalCount));
            Assert.Equal(4.3m, list.AverageRating);
            Assert.Equal(3, list.ReviewCount);
            AssertDistribution(list, 0, 0, 0, 2, 1);
        }
    }

    [Fact]
    public async Task REV_LIST_06_sorts()
    {
        var product = await CreateAsync();
        await ReviewByAsync("Ann", product.Id, 4);
        await ReviewByAsync("Bob", product.Id, 5);
        await ReviewByAsync("Cat", product.Id, 3);

        async Task<IEnumerable<int>> RatingsAsync(string sort) => (await ReviewsAsync(product.Id, $"?sort={sort}")).Items.Select(r => r.Rating);

        Assert.Equal([3, 5, 4], await RatingsAsync("newest"));
        Assert.Equal([4, 5, 3], await RatingsAsync("oldest"));
        Assert.Equal([5, 4, 3], await RatingsAsync("rating_desc"));
        Assert.Equal([3, 4, 5], await RatingsAsync("rating_asc"));
    }

    [Fact]
    public async Task REV_LIST_07_follows_product_visibility()
    {
        var product = await CreateAsync();
        await ReviewByAsync("Ann", product.Id, 5);
        Assert.Equal(HttpStatusCode.NoContent, (await DeleteAsync(product.Id)).StatusCode);

        Assert.Equal(HttpStatusCode.NotFound, (await GetAsync(ReviewsPath(product.Id))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await GetAsync(ReviewsPath(999))).StatusCode);
        Assert.Single((await ReviewsAsync(product.Id, token: "admin")).Items);
    }

    [Fact]
    public async Task REV_LIST_08_bad_parameters_return_400()
    {
        var product = await CreateAsync();

        await RegisterTests.AssertValidationErrorAsync(await GetAsync(ReviewsPath(product.Id) + "?pageSize=101"), "pageSize");
        await RegisterTests.AssertValidationErrorAsync(await GetAsync(ReviewsPath(product.Id) + "?rating=6"), "rating");
        await RegisterTests.AssertValidationErrorAsync(await GetAsync(ReviewsPath(product.Id) + "?sort=best"), "sort");
    }
}
