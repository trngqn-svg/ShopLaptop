using System.Net;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using ShopLaptop.Infrastructure.Data;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Reviews;

// Acceptance criteria REV-DELETE-* from docs/api/reviews.md.
public class DeleteMyReviewTests(ApiFactory factory) : ReviewTestBase(factory)
{
    [Fact]
    public async Task REV_DELETE_01_soft_deletes_and_leaves_the_totals()
    {
        var product = await CreateAsync();
        var (ann, _) = await ReviewByAsync("Ann", product.Id, 1);
        var (_, kept) = await ReviewByAsync("Bob", product.Id, 5);

        Assert.Equal(HttpStatusCode.NoContent, (await DeleteReviewAsync(product.Id, ann.Token)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await DeleteReviewAsync(product.Id, ann.Token)).StatusCode);

        var list = await ReviewsAsync(product.Id);
        Assert.Equal([kept.Id], list.Items.Select(r => r.Id));
        Assert.Equal((5m, 1), (list.AverageRating, list.ReviewCount));
        using var scope = Factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Equal(2, (await db.Database.SqlQueryRaw<int>("""SELECT count(*)::int AS "Value" FROM "Reviews" """).ToListAsync()).Single());
    }

    [Fact]
    public async Task REV_DELETE_02_hidden_review_can_be_deleted_and_its_request_is_withdrawn()
    {
        var product = await CreateAsync();
        var (ann, review) = await ReviewByAsync("Ann", product.Id, 1);
        await HideAsync(review.Id);
        Assert.NotNull((await ReadAsync<Review>(await PostRecheckAsync(product.Id, ann.Token))).RecheckRequestedAt);

        await DeleteOwnAsync(ann, product.Id);

        Assert.Empty((await AllReviewsAsync()).Items);
        Assert.Null((await SaveReviewAsync(ann, product.Id, 5, expected: HttpStatusCode.Created)).RecheckRequestedAt);
    }

    [Fact]
    public async Task REV_DELETE_03_someone_elses_review_is_untouched()
    {
        var product = await CreateAsync();
        var (_, review) = await ReviewByAsync("Bob", product.Id, 5);
        var ann = await RegisterNamedAsync("Ann");

        Assert.Equal(HttpStatusCode.NotFound, (await DeleteReviewAsync(product.Id, ann.Token)).StatusCode);
        Assert.Equal([review.Id], (await ReviewsAsync(product.Id)).Items.Select(r => r.Id));
    }

    [Fact]
    public async Task REV_DELETE_04_without_token_returns_401()
    {
        var product = await CreateAsync();
        await ReviewByAsync("Ann", product.Id, 5);

        Assert.Equal(HttpStatusCode.Unauthorized, (await DeleteReviewAsync(product.Id, null)).StatusCode);
        Assert.Single((await ReviewsAsync(product.Id)).Items);
    }
}
