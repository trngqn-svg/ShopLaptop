using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using ShopLaptop.Core.Auth;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Api.Orders;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Reviews;

// Shared helpers for docs/api/reviews.md. Purchases go through the orders API.
public abstract class ReviewTestBase(ApiFactory factory) : OrderTestBase(factory)
{
    public const string NotEligibleTitle = "Only customers who received this product can review it.";
    public const string NotHiddenTitle = "Only a hidden review can be checked again.";
    public const string AlreadyWaitingTitle = "This review is already waiting to be checked.";

    public static readonly string[] PublicFields =
        ["id", "productId", "authorName", "rating", "comment", "isVerifiedPurchase", "isEdited", "createdAt", "updatedAt"];
    public static readonly string[] ModeratedFields =
        [.. PublicFields, "isHidden", "hiddenReason", "recheckRequestedAt", "productName", "productSlug"];

    // The moderation fields stay at their defaults when a public ReviewDto is read into this record.
    protected sealed record Review(
        int Id, int ProductId, string AuthorName, int Rating, string? Comment, bool IsVerifiedPurchase, bool IsEdited,
        DateTime CreatedAt, DateTime UpdatedAt,
        bool IsHidden, string? HiddenReason, DateTime? RecheckRequestedAt, string? ProductName, string? ProductSlug);
    protected sealed record ReviewList(
        List<Review> Items, int Page, int PageSize, int TotalCount, decimal? AverageRating, int ReviewCount,
        Dictionary<string, int> RatingDistribution);
    protected sealed record ReviewPage(List<Review> Items, int Page, int PageSize, int TotalCount);
    protected sealed record MyReview(string Status, string? ReasonCode, Review? Review);
    protected sealed record Entry(int Id, string Action, string? Reason, string ActorName, DateTime CreatedAt);
    protected sealed record EntryPage(List<Entry> Items, int Page, int PageSize, int TotalCount);

    protected static string ReviewsPath(int productId) => $"{Path}/{productId}/reviews";
    protected static string MinePath(int productId) => $"{ReviewsPath(productId)}/mine";

    // ---------- setup ----------

    protected async Task<Customer> RegisterNamedAsync(string name)
    {
        var response = await Client.RegisterAsync(AuthApi.RegisterBody($"{name.ToLowerInvariant()}@example.com", fullName: name));
        response.EnsureSuccessStatusCode();
        var auth = (await response.Content.ReadFromJsonAsync<AuthResponse>())!;
        return new Customer(auth.AccessToken, auth.User.Id, auth.User.Email);
    }

    protected async Task MoveAsync(int orderId, params string[] statuses)
    {
        foreach (var status in statuses) (await SetStatusAsync(orderId, status)).EnsureSuccessStatusCode();
    }

    protected async Task DeliverAsync(Customer customer, params int[] productIds)
    {
        var order = await PlaceOrderAsync(customer.Token, productIds.Select(id => (id, 1)).ToArray());
        await MoveAsync(order.Id, "Confirmed", "Shipping", "Delivered");
    }

    // A new customer who received the product and reviewed it.
    protected async Task<(Customer Author, Review Review)> ReviewByAsync(string name, int productId, int rating, string? comment = "Text")
    {
        var author = await RegisterNamedAsync(name);
        await DeliverAsync(author, productId);
        return (author, await SaveReviewAsync(author, productId, rating, comment, HttpStatusCode.Created));
    }

    // ---------- author ----------

    protected Task<HttpResponseMessage> PutReviewAsync(int productId, object body, string? token)
        => SendAsync(HttpMethod.Put, MinePath(productId), token, body);

    protected async Task<Review> SaveReviewAsync(
        Customer author, int productId, int rating, string? comment = "Text", HttpStatusCode expected = HttpStatusCode.OK)
        => await ReadAsync<Review>(await PutReviewAsync(productId, new { rating, comment }, author.Token), expected);

    protected Task<HttpResponseMessage> DeleteReviewAsync(int productId, string? token)
        => SendAsync(HttpMethod.Delete, MinePath(productId), token);

    protected async Task DeleteOwnAsync(Customer author, int productId)
        => Assert.Equal(HttpStatusCode.NoContent, (await DeleteReviewAsync(productId, author.Token)).StatusCode);

    protected async Task<MyReview> MineAsync(Customer customer, int productId)
        => await ReadAsync<MyReview>(await SendAsync(HttpMethod.Get, MinePath(productId), customer.Token));

    protected Task<HttpResponseMessage> PostRecheckAsync(int productId, string? token)
        => SendAsync(HttpMethod.Post, MinePath(productId) + "/recheck", token);

    // ---------- admin ----------

    protected async Task<HttpResponseMessage> PutVisibilityAsync(int reviewId, object body, string? token = "admin")
        => await SendAsync(HttpMethod.Put, $"/api/reviews/{reviewId}/visibility", await TokenAsync(token), body);

    protected async Task<Review> HideAsync(int reviewId, string reason = "Spam")
        => await ReadAsync<Review>(await PutVisibilityAsync(reviewId, new { isHidden = true, reason }));

    protected async Task<Review> RestoreAsync(int reviewId)
        => await ReadAsync<Review>(await PutVisibilityAsync(reviewId, new { isHidden = false }));

    protected async Task<ReviewPage> AllReviewsAsync(string query = "")
        => await ReadAsync<ReviewPage>(await GetAsync("/api/reviews" + query, "admin"));

    protected async Task<EntryPage> HistoryAsync(int reviewId)
        => await ReadAsync<EntryPage>(await GetAsync($"/api/reviews/{reviewId}/moderation-history", "admin"));

    // ---------- public ----------

    protected async Task<ReviewList> ReviewsAsync(int productId, string query = "", string? token = null)
        => await ReadAsync<ReviewList>(await GetAsync(ReviewsPath(productId) + query, token));

    protected async Task AssertNotPublicAsync(int productId)
    {
        var list = await ReviewsAsync(productId);
        Assert.Empty(list.Items);
        Assert.Equal(0, list.ReviewCount);
    }

    // ---------- asserts ----------

    protected static async Task<T> ReadAsync<T>(HttpResponseMessage response, HttpStatusCode expected = HttpStatusCode.OK)
    {
        Assert.Equal(expected, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<T>())!;
    }

    protected static async Task AssertNotEligibleAsync(HttpResponseMessage response, string reasonCode)
    {
        await AssertConflictAsync(response, NotEligibleTitle);
        Assert.Equal(reasonCode, (string?)JsonNode.Parse(await response.Content.ReadAsStringAsync())!["reasonCode"]);
    }

    protected static void AssertOnlyFields(JsonNode? node, string[] fields)
        => Assert.Equal(fields.Order(), node!.AsObject().Select(p => p.Key).Order());

    // Counts for 1, 2, 3, 4 and 5 stars.
    protected static void AssertDistribution(ReviewList list, params int[] counts)
        => Assert.Equal(
            counts.Select((count, i) => KeyValuePair.Create($"{i + 1}", count)),
            list.RatingDistribution.OrderBy(p => p.Key));
}
