using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Reviews;

// Acceptance criteria REV-HISTORY-* from docs/api/reviews.md.
public class ModerationHistoryTests(ApiFactory factory) : ReviewTestBase(factory)
{
    [Fact]
    public async Task REV_HISTORY_01_records_every_step_newest_first()
    {
        var product = await CreateAsync();
        var (ann, review) = await ReviewByAsync("Ann", product.Id, 1);
        await HideAsync(review.Id, "Spam");
        await ReadAsync<Review>(await PostRecheckAsync(product.Id, ann.Token));
        await RestoreAsync(review.Id);
        await RestoreAsync(review.Id);

        var page = await HistoryAsync(review.Id);

        Assert.Equal(3, page.TotalCount);
        Assert.Equal(
            [("Restored", null), ("RecheckRequested", null), ("Hidden", "Spam")],
            page.Items.Select(e => (e.Action, e.Reason)));
        Assert.Equal("Ann", page.Items[1].ActorName);
        Assert.Equal(page.Items[0].ActorName, page.Items[2].ActorName);
        Assert.NotEqual("Ann", page.Items[2].ActorName);
        Assert.NotEqual("", page.Items[2].ActorName);
    }

    [Fact]
    public async Task REV_HISTORY_02_survives_delete_and_repost()
    {
        var product = await CreateAsync();
        var (ann, review) = await ReviewByAsync("Ann", product.Id, 1);
        await HideAsync(review.Id, "Spam");
        await DeleteOwnAsync(ann, product.Id);
        Assert.Single((await HistoryAsync(review.Id)).Items);

        await SaveReviewAsync(ann, product.Id, 2, expected: HttpStatusCode.Created);
        await HideAsync(review.Id, "Again");

        Assert.Equal(["Again", "Spam"], (await HistoryAsync(review.Id)).Items.Select(e => e.Reason));
    }

    [Fact]
    public async Task REV_HISTORY_03_requires_admin_and_a_review()
    {
        var product = await CreateAsync();
        var (ann, review) = await ReviewByAsync("Ann", product.Id, 1);
        var url = $"/api/reviews/{review.Id}/moderation-history";

        Assert.Equal(HttpStatusCode.Unauthorized, (await GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await GetAsync(url, ann.Token)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await GetAsync("/api/reviews/999/moderation-history", "admin")).StatusCode);
    }
}
