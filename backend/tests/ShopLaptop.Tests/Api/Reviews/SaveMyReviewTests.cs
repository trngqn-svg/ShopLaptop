using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Reviews;

// Acceptance criteria REV-SAVE-* from docs/api/reviews.md.
public class SaveMyReviewTests(ApiFactory factory) : ReviewTestBase(factory)
{
    [Fact]
    public async Task REV_SAVE_01_creates_a_public_review()
    {
        var product = await CreateAsync();
        var ann = await RegisterNamedAsync("Ann");
        await DeliverAsync(ann, product.Id);

        var response = await PutReviewAsync(product.Id, new { rating = 5, comment = "  Fast and quiet.  " }, ann.Token);

        var review = await ReadAsync<Review>(response, HttpStatusCode.Created);
        var location = response.Headers.Location!;
        Assert.Equal(MinePath(product.Id), location.IsAbsoluteUri ? location.AbsolutePath : location.OriginalString);
        Assert.Equal((product.Id, "Ann", 5, "Fast and quiet."), (review.ProductId, review.AuthorName, review.Rating, review.Comment));
        Assert.True(review.IsVerifiedPurchase);
        Assert.False(review.IsEdited);
        Assert.False(review.IsHidden);
        Assert.Equal(DateTimeKind.Utc, review.CreatedAt.Kind);
        Assert.Equal(review.CreatedAt, review.UpdatedAt);
        Assert.InRange(review.CreatedAt, DateTime.UtcNow.AddMinutes(-1), DateTime.UtcNow.AddMinutes(1));
        Assert.Equal([review.Id], (await ReviewsAsync(product.Id)).Items.Select(r => r.Id));
    }

    [Fact]
    public async Task REV_SAVE_02_replaces_and_marks_as_edited()
    {
        var product = await CreateAsync();
        var (ann, first) = await ReviewByAsync("Ann", product.Id, 5);

        var second = await ReadAsync<Review>(await PutReviewAsync(product.Id, new { rating = 2 }, ann.Token));

        Assert.Equal((first.Id, first.CreatedAt, 2, null), (second.Id, second.CreatedAt, second.Rating, second.Comment));
        Assert.True(second.UpdatedAt > first.UpdatedAt);
        Assert.True(second.IsEdited);
        var list = await ReviewsAsync(product.Id);
        Assert.True(Assert.Single(list.Items).IsEdited);
        Assert.Equal((1, 2m), (list.ReviewCount, list.AverageRating));
    }

    [Fact]
    public async Task REV_SAVE_03_identical_content_is_not_an_edit()
    {
        var product = await CreateAsync();
        var (ann, first) = await ReviewByAsync("Ann", product.Id, 5, "Same");

        Assert.Equal(first, await SaveReviewAsync(ann, product.Id, 5, " Same "));
    }

    [Fact]
    public async Task REV_SAVE_04_needs_a_delivered_order()
    {
        var product = await CreateAsync();
        var ann = await RegisterNamedAsync("Ann");
        var order = await PlaceOrderAsync(ann.Token, (product.Id, 1));

        foreach (var next in new[] { "Confirmed", "Shipping", "Delivered" })
        {
            await AssertNotEligibleAsync(await PutReviewAsync(product.Id, new { rating = 5 }, ann.Token), "OrderNotDelivered");
            await MoveAsync(order.Id, next);
        }

        await SaveReviewAsync(ann, product.Id, 5, expected: HttpStatusCode.Created);
    }

    [Fact]
    public async Task REV_SAVE_05_cancelled_or_missing_order_returns_409()
    {
        var product = await CreateAsync();
        var ann = await RegisterNamedAsync("Ann");
        var bob = await RegisterNamedAsync("Bob");
        await MoveAsync((await PlaceOrderAsync(ann.Token, (product.Id, 1))).Id, "Cancelled");

        await AssertNotEligibleAsync(await PutReviewAsync(product.Id, new { rating = 5 }, ann.Token), "OrderCancelled");
        await AssertNotEligibleAsync(await PutReviewAsync(product.Id, new { rating = 5 }, bob.Token), "NotPurchased");
        await AssertNotPublicAsync(product.Id);
    }

    [Fact]
    public async Task REV_SAVE_06_order_of_another_product_returns_409()
    {
        var bought = await CreateAsync();
        var other = await CreateAsync();
        var ann = await RegisterNamedAsync("Ann");
        await DeliverAsync(ann, bought.Id);

        await AssertNotEligibleAsync(await PutReviewAsync(other.Id, new { rating = 5 }, ann.Token), "NotPurchased");
    }

    [Fact]
    public async Task REV_SAVE_07_admin_and_other_users_orders_give_no_exception()
    {
        var product = await CreateAsync();
        await DeliverAsync(await RegisterNamedAsync("Ann"), product.Id);

        await AssertNotEligibleAsync(await PutReviewAsync(product.Id, new { rating = 5 }, await TokenAsync("admin")), "NotPurchased");
    }

    [Fact]
    public async Task REV_SAVE_08_bad_rating_returns_400()
    {
        var product = await CreateAsync();
        var ann = await RegisterNamedAsync("Ann");
        await DeliverAsync(ann, product.Id);

        foreach (var body in new object[] { new { rating = 0 }, new { rating = 6 }, new { comment = "No stars" } })
            await RegisterTests.AssertValidationErrorAsync(await PutReviewAsync(product.Id, body, ann.Token), "rating");
        await AssertNotPublicAsync(product.Id);
    }

    [Fact]
    public async Task REV_SAVE_09_comment_is_limited_and_blank_becomes_null()
    {
        var product = await CreateAsync();
        var ann = await RegisterNamedAsync("Ann");
        await DeliverAsync(ann, product.Id);

        await RegisterTests.AssertValidationErrorAsync(
            await PutReviewAsync(product.Id, new { rating = 5, comment = new string('a', 1001) }, ann.Token), "comment");
        Assert.Null((await SaveReviewAsync(ann, product.Id, 5, "   ", HttpStatusCode.Created)).Comment);
    }

    [Fact]
    public async Task REV_SAVE_10_editing_a_hidden_review_keeps_it_hidden()
    {
        var product = await CreateAsync();
        var (ann, review) = await ReviewByAsync("Ann", product.Id, 1);
        await HideAsync(review.Id, "Spam");

        var edited = await ReadAsync<Review>(await PutReviewAsync(product.Id, new { rating = 4, comment = "Polite", isHidden = false }, ann.Token));

        Assert.Equal((4, "Polite", true, "Spam"), (edited.Rating, edited.Comment, edited.IsHidden, edited.HiddenReason));
        await AssertNotPublicAsync(product.Id);
    }

    [Fact]
    public async Task REV_SAVE_11_writing_again_reuses_the_deleted_row()
    {
        var product = await CreateAsync();
        var (ann, first) = await ReviewByAsync("Ann", product.Id, 1);
        await DeleteOwnAsync(ann, product.Id);

        var again = await SaveReviewAsync(ann, product.Id, 5, "New", HttpStatusCode.Created);

        Assert.Equal((first.Id, 5, "New", false), (again.Id, again.Rating, again.Comment, again.IsEdited));
        Assert.True(again.CreatedAt > first.CreatedAt);
        var list = await ReviewsAsync(product.Id);
        Assert.Equal([first.Id], list.Items.Select(r => r.Id));
        Assert.Equal(1, list.ReviewCount);
    }

    [Fact]
    public async Task REV_SAVE_12_delete_and_repost_does_not_escape_moderation()
    {
        var product = await CreateAsync();
        var (ann, first) = await ReviewByAsync("Ann", product.Id, 1);
        await HideAsync(first.Id, "Spam");
        await DeleteOwnAsync(ann, product.Id);

        var again = await SaveReviewAsync(ann, product.Id, 5, "New", HttpStatusCode.Created);

        Assert.Equal((first.Id, true, "Spam"), (again.Id, again.IsHidden, again.HiddenReason));
        await AssertNotPublicAsync(product.Id);
    }

    [Fact]
    public async Task REV_SAVE_13_needs_a_token_and_a_product()
    {
        var product = await CreateAsync();

        Assert.Equal(HttpStatusCode.Unauthorized, (await PutReviewAsync(product.Id, new { rating = 5 }, null)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await PutReviewAsync(999, new { rating = 5 }, await TokenAsync("customer"))).StatusCode);
    }
}
