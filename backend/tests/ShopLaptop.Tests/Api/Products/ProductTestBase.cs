using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core.Auth;
using ShopLaptop.Infrastructure.Data;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Products;

// Shared helpers for docs/api/products.md. Brands and categories are created through their own (implemented) API.
public abstract class ProductTestBase(ApiFactory factory) : ApiTestBase(factory)
{
    public const string Path = "/api/products";
    public const string ConflictTitle = "Product already exists.";

    public static readonly string[] SummaryFields =
        ["id", "sku", "name", "slug", "price", "finalPrice", "discountPercent", "averageRating", "reviewCount", "stock", "brand", "category", "cpu", "gpu", "ramGb", "storageGb", "screenInches", "thumbnailUrl", "isActive"];
    public static readonly string[] DetailFields = [.. SummaryFields, "description", "imageUrls", "sale", "createdAt", "updatedAt"];

    protected sealed record NamedRef(int Id, string Name, string Slug);
    protected sealed record Sale(bool IsEnabled, decimal? SalePrice, DateTime? StartsAt, DateTime? EndsAt);
    protected sealed record Product(
        int Id, string Sku, string Name, string Slug, decimal Price, int Stock, NamedRef Brand, NamedRef Category,
        string Cpu, string? Gpu, int RamGb, int StorageGb, decimal ScreenInches, string? ThumbnailUrl, bool IsActive,
        string? Description, List<string>? ImageUrls, DateTime? CreatedAt, DateTime? UpdatedAt,
        decimal FinalPrice, int? DiscountPercent, Sale? Sale, decimal? AverageRating, int ReviewCount);
    protected sealed record ProductPage(List<Product> Items, int Page, int PageSize, int TotalCount);

    private string? _adminToken;
    private int? _brandId, _categoryId;
    private int _counter;

    // ---------- bodies ----------

    // A valid create body; the defaults get a fresh sku and name each call. Override or remove keys per test.
    public static Dictionary<string, object?> ValidBody(int brandId, int categoryId, string sku, string name) => new()
    {
        ["sku"] = sku,
        ["name"] = name,
        ["description"] = "A laptop",
        ["price"] = 1000.00m,
        ["stock"] = 10,
        ["brandId"] = brandId,
        ["categoryId"] = categoryId,
        ["cpu"] = "AMD Ryzen 7 7840HS",
        ["gpu"] = "NVIDIA RTX 4060",
        ["ramGb"] = 16,
        ["storageGb"] = 512,
        ["screenInches"] = 15.6m,
        ["isActive"] = true,
        ["imageUrls"] = new[] { "https://cdn.example.com/a.jpg" },
    };

    protected async Task<Dictionary<string, object?>> BodyAsync(params (string Key, object? Value)[] overrides)
    {
        _counter++;
        var body = ValidBody(await BrandIdAsync(), await CategoryIdAsync(), $"SKU-{_counter}", $"Laptop {_counter}");
        foreach (var (key, value) in overrides) body[key] = value;
        return body;
    }

    // ---------- writes ----------

    protected async Task<Product> CreateAsync(params (string Key, object? Value)[] overrides)
    {
        var response = await PostAsync(await BodyAsync(overrides));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<Product>())!;
    }

    protected async Task<HttpResponseMessage> PostAsync(object body, string? token = "admin")
        => await SendAsync(HttpMethod.Post, Path, await TokenAsync(token), body);

    protected async Task<HttpResponseMessage> PutAsync(int id, object body, string? token = "admin")
        => await SendAsync(HttpMethod.Put, $"{Path}/{id}", await TokenAsync(token), body);

    protected async Task<HttpResponseMessage> PutStockAsync(int id, object body, string? token = "admin")
        => await SendAsync(HttpMethod.Put, $"{Path}/{id}/stock", await TokenAsync(token), body);

    protected async Task<HttpResponseMessage> PutSaleAsync(int id, object body, string? token = "admin")
        => await SendAsync(HttpMethod.Put, $"{Path}/{id}/sale", await TokenAsync(token), body);

    protected async Task<Product> SetSaleAsync(
        int id, decimal? salePrice, bool isEnabled = true, DateTime? startsAt = null, DateTime? endsAt = null)
    {
        var response = await PutSaleAsync(id, new { isEnabled, salePrice, startsAt, endsAt });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<Product>())!;
    }

    protected async Task<HttpResponseMessage> DeleteAsync(int id, string? token = "admin")
        => await SendAsync(HttpMethod.Delete, $"{Path}/{id}", await TokenAsync(token));

    protected async Task<int> CreateBrandAsync(string name) => await CreateNamedAsync("/api/brands", name);
    protected async Task<int> CreateCategoryAsync(string name) => await CreateNamedAsync("/api/categories", name);

    // ---------- reads ----------

    protected async Task<HttpResponseMessage> GetAsync(string url, string? token = null)
        => await SendAsync(HttpMethod.Get, url, await TokenAsync(token));

    protected async Task<ProductPage> ListAsync(string query = "", string? token = null)
    {
        var response = await GetAsync(Path + query, token);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<ProductPage>())!;
    }

    protected async Task<Product> GetProductAsync(int id, string? token = "admin")
    {
        var response = await GetAsync($"{Path}/{id}", token);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<Product>())!;
    }

    // Every product, active or not, as an Admin sees them.
    protected async Task<int> ProductCountAsync() => (await ListAsync("?includeInactive=true", "admin")).TotalCount;

    // ---------- asserts ----------

    protected static async Task AssertConflictAsync(HttpResponseMessage response, string title = ConflictTitle)
    {
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal(title, (await response.Content.ReadFromJsonAsync<ProblemDetails>())!.Title);
    }

    protected static void AssertHasFields(JsonNode? node, string[] fields)
    {
        var obj = node!.AsObject();
        foreach (var field in fields) Assert.True(obj.ContainsKey(field), $"field '{field}' missing");
    }

    protected static void AssertSameJson(string expected, string actual)
        => Assert.True(JsonNode.DeepEquals(JsonNode.Parse(expected), JsonNode.Parse(actual)), $"expected {expected}\nactual   {actual}");

    // ---------- tokens ----------

    // "admin" | "customer" | null (no token)
    protected async Task<string?> TokenAsync(string? who) => who switch
    {
        null => null,
        "admin" => await AdminTokenAsync(),
        "customer" => await CustomerTokenAsync(),
        _ => who, // a raw token
    };

    private async Task<string> AdminTokenAsync()
    {
        if (_adminToken is not null) return _adminToken;
        await IdentitySeeder.SeedAsync(Factory.Services, "admin@test.local", "Admin#12345");
        var login = await Client.LoginAsync("admin@test.local", "Admin#12345");
        login.EnsureSuccessStatusCode();
        return _adminToken = (await login.Content.ReadFromJsonAsync<AuthResponse>())!.AccessToken;
    }

    private async Task<string> CustomerTokenAsync()
    {
        var response = await Client.RegisterAsync(AuthApi.RegisterBody($"customer{Guid.NewGuid():N}@test.local"));
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<AuthResponse>())!.AccessToken;
    }

    // ---------- internals ----------

    private async Task<int> BrandIdAsync() => _brandId ??= await CreateBrandAsync("Default Brand");
    private async Task<int> CategoryIdAsync() => _categoryId ??= await CreateCategoryAsync("Default Category");

    private async Task<int> CreateNamedAsync(string path, string name)
    {
        var response = await SendAsync(HttpMethod.Post, path, await AdminTokenAsync(), new { name });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (int)JsonNode.Parse(await response.Content.ReadAsStringAsync())!["id"]!;
    }

    protected Task<HttpResponseMessage> SendAsync(HttpMethod method, string url, string? token, object? body = null)
    {
        var request = new HttpRequestMessage(method, url);
        if (token is not null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (body is not null) request.Content = JsonContent.Create(body);
        return Client.SendAsync(request);
    }
}
