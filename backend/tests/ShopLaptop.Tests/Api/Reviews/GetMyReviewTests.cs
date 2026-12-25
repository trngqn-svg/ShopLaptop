using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Reviews;

// Acceptance criteria REV-MINE-* from docs/api/reviews.md.
public class GetMyReviewTests(ApiFactory factory) : ReviewTestBase(factory)
{
    [Fact]
    public async Task REV_MINE_01_not_purchased()
    {
        var product = await CreateAsync();
        var ann = await RegisterNamedAsync("Ann");

        Assert.Equal(new MyReview("NotEligible", "NotPurchased", null), await MineAsync(ann, product.Id));
    }

    [Fact]
    public async Task REV_MINE_02_order_not_delivered()
    {
        var product = await CreateAsync();
        var ann = await RegisterNamedAsync("Ann");
        await PlaceOrderAsync(ann.Token, (product.Id, 1));

        Assert.Equal(new MyReview("NotEligible", "OrderNotDelivered", null), await MineAsync(ann, product.Id));
    }

    [Fact]
    public async Task REV_MINE_03_order_cancelled_until_there_is_an_open_one()
    {
        var product = await CreateAsync();
        var ann = await RegisterNamedAsync("Ann");
        var order = await PlaceOrderAsync(ann.Token, (product.Id, 1));
        await MoveAsync(order.Id, "Cancelled");
        Assert.Equal(new MyReview("NotEligible", "OrderCancelled", null), await MineAsync(ann, product.Id));

        await PlaceOrderAsync(ann.Token, (product.Id, 1));

        Assert.Equal(new MyReview("NotEligible", "OrderNotDelivered", null), await MineAsync(ann, product.Id));
    }

    [Fact]
    public async Task REV_MINE_04_can_review_after_delivery()
    {
        var product = await CreateAsync();
        var ann = await RegisterNamedAsync("Ann");
        await DeliverAsync(ann, product.Id);

        Assert.Equal(new MyReview("CanReview", null, null), await MineAsync(ann, product.Id));
    }

    [Fact]
    public async Task REV_MINE_05_returns_the_callers_own_review()
    {
        var product = await CreateAsync();
        var (ann, review) = await ReviewByAsync("Ann", product.Id, 5);
        await ReviewByAsync("Bob", product.Id, 1);

        var response = await SendAsync(HttpMethod.Get, MinePath(product.Id), ann.Token);

        Assert.Equal(new MyReview("Reviewed", null, review), await ReadAsync<MyReview>(response));
        AssertOnlyFields(JsonNode.Parse(await response.Content.ReadAsStringAsync())!["review"], ModeratedFields);
    }

    [Fact]
    public async Task REV_MINE_06_shows_why_it_is_hidden()
    {
        var product = await CreateAsync();
        var (ann, review) = await ReviewByAsync("Ann", product.Id, 5);
        await HideAsync(review.Id, "Spam");

        var mine = await MineAsync(ann, product.Id);

        Assert.Equal("Reviewed", mine.Status);
        Assert.True(mine.Review!.IsHidden);
        Assert.Equal("Spam", mine.Review.HiddenReason);
    }

    [Fact]
    public async Task REV_MINE_07_can_review_again_after_deleting()
    {
        var product = await CreateAsync();
        var (ann, _) = await ReviewByAsync("Ann", product.Id, 5);
        await DeleteOwnAsync(ann, product.Id);

        Assert.Equal(new MyReview("CanReview", null, null), await MineAsync(ann, product.Id));
    }

    [Fact]
    public async Task REV_MINE_08_needs_a_token_and_a_product()
    {
        var product = await CreateAsync();

        Assert.Equal(HttpStatusCode.Unauthorized, (await GetAsync(MinePath(product.Id))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await GetAsync(MinePath(999), "customer")).StatusCode);
    }
}
