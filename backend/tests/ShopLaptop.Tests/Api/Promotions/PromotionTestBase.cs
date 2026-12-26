using System.Net;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Api.Reviews;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Promotions;

// Shared helpers for docs/api/promotions.md and the promotion codes part of docs/api/orders.md.
public abstract class PromotionTestBase(ApiFactory factory) : ReviewTestBase(factory)
{
    protected const string PromotionsPath = "/api/promotions";
    protected const string PreviewPath = PromotionsPath + "/preview";
    protected const string NotUsableTitle = "This code cannot be used.";

    protected static readonly string[] PromotionFields =
        ["id", "code", "type", "value", "maxDiscount", "minSubtotal", "startsAt", "endsAt", "usageLimit", "usedCount", "isActive", "status", "createdAt"];

    protected sealed record Promotion(
        int Id, string Code, string Type, decimal Value, decimal? MaxDiscount, decimal? MinSubtotal, DateTime? StartsAt, DateTime? EndsAt,
        int? UsageLimit, int UsedCount, bool IsActive, string Status, DateTime CreatedAt);
    protected sealed record PromotionPage(List<Promotion> Items, int Page, int PageSize, int TotalCount);
    protected sealed record Preview(string Code, decimal Subtotal, decimal Discount, decimal Total);

    // 10% off without conditions. Override, or remove a key with Without().
    protected static Dictionary<string, object?> PromotionBody(string code = "TET2027", params (string Key, object? Value)[] overrides)
    {
        var body = new Dictionary<string, object?> { ["code"] = code, ["type"] = "Percent", ["value"] = 10, ["isActive"] = true };
        foreach (var (key, value) in overrides) body[key] = value;
        return body;
    }

    protected static Dictionary<string, object?> Without(Dictionary<string, object?> body, string key)
    {
        body.Remove(key);
        return body;
    }

    protected async Task<HttpResponseMessage> PostPromotionAsync(object body)
        => await SendAsync(HttpMethod.Post, PromotionsPath, await TokenAsync("admin"), body);

    protected async Task<HttpResponseMessage> PutPromotionAsync(int id, object body)
        => await SendAsync(HttpMethod.Put, $"{PromotionsPath}/{id}", await TokenAsync("admin"), body);

    protected async Task<HttpResponseMessage> DeletePromotionAsync(int id)
        => await SendAsync(HttpMethod.Delete, $"{PromotionsPath}/{id}", await TokenAsync("admin"));

    protected async Task<Promotion> CreatePromotionAsync(string code = "TET2027", params (string Key, object? Value)[] overrides)
        => await ReadAsync<Promotion>(await PostPromotionAsync(PromotionBody(code, overrides)), HttpStatusCode.Created);

    protected async Task<Promotion> GetPromotionAsync(int id)
        => await ReadAsync<Promotion>(await GetAsync($"{PromotionsPath}/{id}", "admin"));

    protected async Task<PromotionPage> ListPromotionsAsync(string query = "")
        => await ReadAsync<PromotionPage>(await GetAsync(PromotionsPath + query, "admin"));

    protected Task<int> SetUsedCountAsync(int id, int usedCount)
        => ExecuteAsync("""UPDATE "Promotions" SET "UsedCount" = $2 WHERE "Id" = $1""", id, usedCount);

    protected Task<HttpResponseMessage> PreviewAsync(string? code, string? token, params (int ProductId, int Quantity)[] lines)
        => SendAsync(HttpMethod.Post, PreviewPath, token, new { code, items = OrderBody(lines)["items"] });

    protected Task<HttpResponseMessage> OrderWithCodeAsync(string? code, string token, params (int ProductId, int Quantity)[] lines)
    {
        var body = OrderBody(lines);
        body["promotionCode"] = code;
        return PostOrderAsync(body, token);
    }

    protected async Task<Order> PlaceWithCodeAsync(string? code, string token, params (int ProductId, int Quantity)[] lines)
        => await ReadAsync<Order>(await OrderWithCodeAsync(code, token, lines), HttpStatusCode.Created);

    protected static async Task<JsonNode> AssertNotUsableAsync(HttpResponseMessage response, string reasonCode)
    {
        await AssertConflictAsync(response, NotUsableTitle);
        var problem = JsonNode.Parse(await response.Content.ReadAsStringAsync())!;
        Assert.Equal(reasonCode, (string?)problem["reasonCode"]);
        return problem;
    }
}
