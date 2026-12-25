using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core.Auth;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Profile;

// Shared helpers for docs/api/profile.md.
public abstract class ProfileTestBase(ApiFactory factory) : ApiTestBase(factory)
{
    protected const string ProfilePath = "/api/profile";
    protected const string AvatarPath = "/api/profile/avatar";
    protected const string PasswordPath = "/api/profile/password";
    protected const string Email = "an@example.com";

    protected async Task<string> NewUserAsync(string email = Email)
    {
        var response = await Client.RegisterAsync(AuthApi.RegisterBody(email));
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<AuthResponse>())!.AccessToken;
    }

    protected Task<HttpResponseMessage> SendAsync(HttpMethod method, string path, string? token, object? body = null)
    {
        var request = new HttpRequestMessage(method, path);
        if (token is not null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (body is not null) request.Content = JsonContent.Create(body);
        return Client.SendAsync(request);
    }

    protected Task<HttpResponseMessage> PutAsync(string path, string? token, object body)
        => SendAsync(HttpMethod.Put, path, token, body);

    // What the user looks like to the next login.
    protected async Task<UserDto> LoginUserAsync(string email = Email)
    {
        var response = await Client.LoginAsync(email);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<AuthResponse>())!.User;
    }

    protected static async Task<UserDto> UserAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<UserDto>())!;
    }

    protected static async Task AssertInvalidAsync(HttpResponseMessage response, params string[] fields)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>();
        foreach (var field in fields) Assert.Contains(field, problem!.Errors.Keys);
    }
}
