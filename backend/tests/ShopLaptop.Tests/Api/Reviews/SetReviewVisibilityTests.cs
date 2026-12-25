using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Reviews;

// Acceptance criteria REV-HIDE-* from docs/api/reviews.md.
public class SetReviewVisibilityTests(ApiFactory factory) : ReviewTestBase(factory)
{
    [Fact]
    public async Task REV_HIDE_01_hides_with_a_reason()
    {
        var product = await CreateAsync();
        var (_, review) = await ReviewByAsync("Ann", product.Id, 1);

        var hidden = await HideAsync(review.Id, "  Spam  ");

        Assert.Equal(review with { IsHidden = true, HiddenReason = "Spam" }, hidden);
        await AssertNotPublicAsync(product.Id);
    }

    [Fact]
    public async Task REV_HIDE_02_reason_is_required_and_limited()
    {
        var product = await CreateAsync();
        var (_, review) = await ReviewByAsync("Ann", product.Id, 1);

        foreach (var reason in new[] { null, "  ", new string('a', 501) })
            await RegisterTests.AssertValidationErrorAsync(await PutVisibilityAsync(review.Id, new { isHidden = true, reason }), "reason");
        Assert.Single((await ReviewsAsync(product.Id)).Items);
    }

    [Fact]
    public async Task REV_HIDE_03_restoring_makes_it_public_and_closes_the_request()
    {
        var product = await CreateAsync();
        var (ann, review) = await ReviewByAsync("Ann", product.Id, 1);
        await HideAsync(review.Id);
        await ReadAsync<Review>(await PostRecheckAsync(product.Id, ann.Token));

        Assert.Equal(review, await RestoreAsync(review.Id));
        Assert.Equal([review.Id], (await ReviewsAsync(product.Id)).Items.Select(r => r.Id));
    }

    [Fact]
    public async Task REV_HIDE_04_admin_cannot_change_the_content()
    {
        var product = await CreateAsync();
        var (_, review) = await ReviewByAsync("Ann", product.Id, 1, "Bad");

        foreach (var isHidden in new[] { true, false })
        {
            var result = await ReadAsync<Review>(
                await PutVisibilityAsync(review.Id, new { isHidden, reason = "Spam", rating = 5, comment = "Great" }));
            Assert.Equal((1, "Bad", false), (result.Rating, result.Comment, result.IsEdited));
        }
    }

    [Fact]
    public async Task REV_HIDE_05_missing_flag_unknown_and_deleted_review()
    {
        var product = await CreateAsync();
        var (ann, review) = await ReviewByAsync("Ann", product.Id, 1);
        var body = new { isHidden = true, reason = "Spam" };

        await RegisterTests.AssertValidationErrorAsync(await PutVisibilityAsync(review.Id, new { }), "isHidden");
        Assert.Equal(HttpStatusCode.NotFound, (await PutVisibilityAsync(999, body)).StatusCode);
        await DeleteOwnAsync(ann, product.Id);
        Assert.Equal(HttpStatusCode.NotFound, (await PutVisibilityAsync(review.Id, body)).StatusCode);
    }

    [Fact]
    public async Task REV_HIDE_06_requires_admin()
    {
        var product = await CreateAsync();
        var (ann, review) = await ReviewByAsync("Ann", product.Id, 1);
        var body = new { isHidden = true, reason = "Spam" };

        Assert.Equal(HttpStatusCode.Unauthorized, (await PutVisibilityAsync(review.Id, body, null)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await PutVisibilityAsync(review.Id, body, ann.Token)).StatusCode);
        Assert.Single((await ReviewsAsync(product.Id)).Items);
    }
}
