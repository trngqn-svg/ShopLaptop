using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Reviews;

// Acceptance criteria REV-RECHECK-* from docs/api/reviews.md.
public class RequestRecheckTests(ApiFactory factory) : ReviewTestBase(factory)
{
    [Fact]
    public async Task REV_RECHECK_01_opens_a_request_but_stays_hidden()
    {
        var product = await CreateAsync();
        var (ann, review) = await ReviewByAsync("Ann", product.Id, 1);
        await HideAsync(review.Id);
        await SaveReviewAsync(ann, product.Id, 4, "Polite");

        var asked = await ReadAsync<Review>(await PostRecheckAsync(product.Id, ann.Token));

        Assert.True(asked.IsHidden);
        Assert.InRange(asked.RecheckRequestedAt!.Value, DateTime.UtcNow.AddMinutes(-1), DateTime.UtcNow.AddMinutes(1));
        await AssertNotPublicAsync(product.Id);
        Assert.Equal([review.Id], (await AllReviewsAsync("?recheckRequested=true")).Items.Select(r => r.Id));
    }

    [Fact]
    public async Task REV_RECHECK_02_second_request_returns_409()
    {
        var product = await CreateAsync();
        var (ann, review) = await ReviewByAsync("Ann", product.Id, 1);
        await HideAsync(review.Id);
        await ReadAsync<Review>(await PostRecheckAsync(product.Id, ann.Token));

        await AssertConflictAsync(await PostRecheckAsync(product.Id, ann.Token), AlreadyWaitingTitle);
        Assert.Single((await HistoryAsync(review.Id)).Items, e => e.Action == "RecheckRequested");
    }

    [Fact]
    public async Task REV_RECHECK_03_needs_a_hidden_review()
    {
        var product = await CreateAsync();
        var (ann, _) = await ReviewByAsync("Ann", product.Id, 5);
        var bob = await RegisterNamedAsync("Bob");

        await AssertConflictAsync(await PostRecheckAsync(product.Id, ann.Token), NotHiddenTitle);
        Assert.Equal(HttpStatusCode.NotFound, (await PostRecheckAsync(product.Id, bob.Token)).StatusCode);
    }

    [Fact]
    public async Task REV_RECHECK_04_hiding_again_answers_the_request()
    {
        var product = await CreateAsync();
        var (ann, review) = await ReviewByAsync("Ann", product.Id, 1);
        await HideAsync(review.Id);
        await ReadAsync<Review>(await PostRecheckAsync(product.Id, ann.Token));

        var refused = await HideAsync(review.Id, "Still spam");

        Assert.Equal((true, "Still spam", null), (refused.IsHidden, refused.HiddenReason, refused.RecheckRequestedAt));
        Assert.Equal(HttpStatusCode.OK, (await PostRecheckAsync(product.Id, ann.Token)).StatusCode);
    }

    [Fact]
    public async Task REV_RECHECK_05_without_token_returns_401()
    {
        var product = await CreateAsync();

        Assert.Equal(HttpStatusCode.Unauthorized, (await PostRecheckAsync(product.Id, null)).StatusCode);
    }
}
