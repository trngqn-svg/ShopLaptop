using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core.Auth;
using ShopLaptop.Infrastructure.Data;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Api.Products;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Catalog;

// Brands and categories share one contract shape (docs/api/brands.md, docs/api/categories.md).
// Each acceptance criterion is a scenario here; the per-resource classes give each one its ID in the test name.
public abstract class NamedResourceTests(ApiFactory factory, string path, string conflictTitle) : ApiTestBase(factory)
{
    protected sealed record NamedItem(int Id, string Name, string Slug);
    protected sealed record PageOf(List<NamedItem> Items, int Page, int PageSize, int TotalCount);

    private string? _adminToken;

    // ---------- list ----------

    protected async Task List_is_public_and_sorted_by_name(string[] names, string[] expectedOrder)
    {
        foreach (var n in names) await CreateAsync(n);

        var page = await GetPageAsync("");

        Assert.Equal(expectedOrder, page.Items.Select(i => i.Name));
        Assert.Equal(1, page.Page);
        Assert.Equal(20, page.PageSize);
        Assert.Equal(names.Length, page.TotalCount);
    }

    protected async Task List_pages(string[] fiveNames, string[] expectedPage2)
    {
        foreach (var n in fiveNames) await CreateAsync(n);

        var page = await GetPageAsync("?page=2&pageSize=2");

        Assert.Equal(expectedPage2, page.Items.Select(i => i.Name));
        Assert.Equal(2, page.Page);
        Assert.Equal(2, page.PageSize);
        Assert.Equal(5, page.TotalCount);
    }

    protected async Task List_empty()
    {
        var page = await GetPageAsync("");

        Assert.Empty(page.Items);
        Assert.Equal(0, page.TotalCount);
    }

    protected async Task List_rejects(string query, string field)
        => await RegisterTests.AssertValidationErrorAsync(await Client.GetAsync(path + query), field);

    // ---------- get ----------

    protected async Task Get_returns_item(string name)
    {
        var created = await CreateAsync(name);

        var response = await Client.GetAsync($"{path}/{created.Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(created, await response.Content.ReadFromJsonAsync<NamedItem>());
    }

    protected async Task Get_unknown_returns_404()
        => Assert.Equal(HttpStatusCode.NotFound, (await Client.GetAsync($"{path}/999")).StatusCode);

    // ---------- create ----------

    protected async Task Create_returns_201_with_location(string name, string expectedSlug)
    {
        var response = await SendAsync(HttpMethod.Post, path, await AdminTokenAsync(), new { name });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var body = (await response.Content.ReadFromJsonAsync<NamedItem>())!;
        Assert.Equal(name, body.Name);
        Assert.Equal(expectedSlug, body.Slug);
        var location = response.Headers.Location!;
        Assert.Equal($"{path}/{body.Id}", location.IsAbsoluteUri ? location.AbsolutePath : location.OriginalString);
        Assert.Equal(body, await Client.GetFromJsonAsync<NamedItem>($"{path}/{body.Id}"));
    }

    protected async Task Create_stores(string sentName, string expectedName, string expectedSlug)
    {
        var response = await SendAsync(HttpMethod.Post, path, await AdminTokenAsync(), new { name = sentName });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var body = (await response.Content.ReadFromJsonAsync<NamedItem>())!;
        Assert.Equal(expectedName, body.Name);
        Assert.Equal(expectedSlug, body.Slug);
    }

    protected async Task Create_rejects_name(string name)
    {
        var response = await SendAsync(HttpMethod.Post, path, await AdminTokenAsync(), new { name });

        await RegisterTests.AssertValidationErrorAsync(response, "name");
        Assert.Equal(0, await CountAsync());
    }

    protected async Task Create_conflicts(string existing, string name)
    {
        await CreateAsync(existing);

        var response = await SendAsync(HttpMethod.Post, path, await AdminTokenAsync(), new { name });

        await AssertConflictAsync(response);
        Assert.Equal(1, await CountAsync());
    }

    protected async Task Create_without_token_returns_401(string name)
    {
        var response = await SendAsync(HttpMethod.Post, path, null, new { name });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal(0, await CountAsync());
    }

    protected async Task Create_as_customer_returns_403(string name)
    {
        var response = await SendAsync(HttpMethod.Post, path, await CustomerTokenAsync(), new { name });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal(0, await CountAsync());
    }

    // ---------- update ----------

    protected async Task Update_renames(string existing, string newName, string expectedSlug)
    {
        var item = await CreateAsync(existing);

        var response = await SendAsync(HttpMethod.Put, $"{path}/{item.Id}", await AdminTokenAsync(), new { name = newName });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var expected = new NamedItem(item.Id, newName, expectedSlug);
        Assert.Equal(expected, await response.Content.ReadFromJsonAsync<NamedItem>());
        Assert.Equal(expected, await Client.GetFromJsonAsync<NamedItem>($"{path}/{item.Id}"));
    }

    protected async Task Update_conflicts(string target, string other, string newName)
    {
        var item = await CreateAsync(target);
        await CreateAsync(other);

        var response = await SendAsync(HttpMethod.Put, $"{path}/{item.Id}", await AdminTokenAsync(), new { name = newName });

        await AssertConflictAsync(response);
        Assert.Equal(item, await Client.GetFromJsonAsync<NamedItem>($"{path}/{item.Id}"));
    }

    protected async Task Update_unknown_returns_404(string name)
    {
        var response = await SendAsync(HttpMethod.Put, $"{path}/999", await AdminTokenAsync(), new { name });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    protected async Task Update_rejects_name(string existing, string name)
    {
        var item = await CreateAsync(existing);

        var response = await SendAsync(HttpMethod.Put, $"{path}/{item.Id}", await AdminTokenAsync(), new { name });

        await RegisterTests.AssertValidationErrorAsync(response, "name");
        Assert.Equal(item, await Client.GetFromJsonAsync<NamedItem>($"{path}/{item.Id}"));
    }

    protected async Task Update_without_token_returns_401(string existing)
    {
        var item = await CreateAsync(existing);

        var response = await SendAsync(HttpMethod.Put, $"{path}/{item.Id}", null, new { name = existing + " X" });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    protected async Task Update_as_customer_returns_403(string existing)
    {
        var item = await CreateAsync(existing);

        var response = await SendAsync(HttpMethod.Put, $"{path}/{item.Id}", await CustomerTokenAsync(), new { name = existing + " X" });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    // ---------- delete ----------

    protected async Task Delete_removes(string name)
    {
        var item = await CreateAsync(name);

        var response = await SendAsync(HttpMethod.Delete, $"{path}/{item.Id}", await AdminTokenAsync());

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Client.GetAsync($"{path}/{item.Id}")).StatusCode);
    }

    protected async Task Delete_unknown_returns_404()
    {
        var response = await SendAsync(HttpMethod.Delete, $"{path}/999", await AdminTokenAsync());

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    protected async Task Delete_without_token_returns_401(string name)
    {
        var item = await CreateAsync(name);

        var response = await SendAsync(HttpMethod.Delete, $"{path}/{item.Id}", null);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Client.GetAsync($"{path}/{item.Id}")).StatusCode);
    }

    protected async Task Delete_as_customer_returns_403(string name)
    {
        var item = await CreateAsync(name);

        var response = await SendAsync(HttpMethod.Delete, $"{path}/{item.Id}", await CustomerTokenAsync());

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Client.GetAsync($"{path}/{item.Id}")).StatusCode);
    }

    // Products reference brands and categories, so the "other" resource is created too (docs/api/products.md).
    protected async Task Delete_in_use_returns_409(string name, string field, string otherPath, string otherField, string inUseTitle)
    {
        var item = await CreateAsync(name);
        var other = await SendAsync(HttpMethod.Post, otherPath, await AdminTokenAsync(), new { name = "Other" });
        var otherId = (await other.Content.ReadFromJsonAsync<NamedItem>())!.Id;
        var body = ProductTestBase.ValidBody(0, 0, "SKU-1", "Laptop 1");
        body[field] = item.Id;
        body[otherField] = otherId;
        var product = await SendAsync(HttpMethod.Post, ProductTestBase.Path, await AdminTokenAsync(), body);
        Assert.Equal(HttpStatusCode.Created, product.StatusCode);

        var response = await SendAsync(HttpMethod.Delete, $"{path}/{item.Id}", await AdminTokenAsync());

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal(inUseTitle, (await response.Content.ReadFromJsonAsync<ProblemDetails>())!.Title);
        Assert.Equal(HttpStatusCode.OK, (await Client.GetAsync($"{path}/{item.Id}")).StatusCode);
    }

    // ---------- helpers ----------

    private async Task<NamedItem> CreateAsync(string name)
    {
        var response = await SendAsync(HttpMethod.Post, path, await AdminTokenAsync(), new { name });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<NamedItem>())!;
    }

    private async Task<PageOf> GetPageAsync(string query)
    {
        var response = await Client.GetAsync(path + query);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<PageOf>())!;
    }

    private async Task<int> CountAsync() => (await GetPageAsync("")).TotalCount;

    private async Task AssertConflictAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal(conflictTitle, (await response.Content.ReadFromJsonAsync<ProblemDetails>())!.Title);
    }

    private Task<HttpResponseMessage> SendAsync(HttpMethod method, string url, string? token, object? body = null)
    {
        var request = new HttpRequestMessage(method, url);
        if (token is not null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (body is not null) request.Content = JsonContent.Create(body);
        return Client.SendAsync(request);
    }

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
        var response = await Client.RegisterAsync(AuthApi.RegisterBody("customer@test.local"));
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<AuthResponse>())!.AccessToken;
    }
}
