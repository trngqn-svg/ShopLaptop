using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.JsonWebTokens;
using ShopLaptop.Core.Auth;
using ShopLaptop.Infrastructure.Data;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Auth;

public class LoginTests(ApiFactory factory) : ApiTestBase(factory)
{
    private const string InvalidTitle = "Invalid email or password.";

    private async Task RegisterAsync(string email = "an@example.com")
        => (await Client.RegisterAsync(AuthApi.RegisterBody(email))).EnsureSuccessStatusCode();

    private static async Task AssertInvalidCredentialsAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Equal(InvalidTitle, problem!.Title);
        Assert.Null(AuthApi.RefreshCookie(response));
    }

    [Fact]
    public async Task AUTH_LOGIN_01_valid_credentials_return_200_and_refresh_cookie()
    {
        await RegisterAsync();

        var response = await Client.LoginAsync("an@example.com");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.Equal("an@example.com", body!.User.Email);
        Assert.Equal(["Customer"], body.User.Roles);
        Assert.False(string.IsNullOrEmpty(body.AccessToken));
        var cookie = AuthApi.RefreshCookie(response);
        Assert.NotNull(cookie);
        Assert.False(string.IsNullOrEmpty(cookie.Value.ToString()));
        Assert.Equal("/api/auth", cookie.Path.ToString());
        Assert.True(cookie.Secure);
        Assert.True(cookie.HttpOnly);
        Assert.Equal(Microsoft.Net.Http.Headers.SameSiteMode.Strict, cookie.SameSite);
        Assert.InRange(cookie.Expires!.Value, DateTimeOffset.UtcNow.AddDays(7).AddMinutes(-2), DateTimeOffset.UtcNow.AddDays(7).AddMinutes(2));
    }

    [Fact]
    public async Task AUTH_LOGIN_02_email_is_case_insensitive()
    {
        await RegisterAsync("an@example.com");

        var response = await Client.LoginAsync("AN@Example.COM");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task AUTH_LOGIN_03_wrong_password_returns_401_without_cookie()
    {
        await RegisterAsync();

        var response = await Client.LoginAsync("an@example.com", "Wrong#123");

        await AssertInvalidCredentialsAsync(response);
    }

    [Fact]
    public async Task AUTH_LOGIN_04_unknown_email_returns_same_401()
    {
        var response = await Client.LoginAsync("nobody@example.com");

        await AssertInvalidCredentialsAsync(response);
    }

    [Fact]
    public async Task AUTH_LOGIN_05_locked_out_after_5_failures_even_with_right_password()
    {
        await RegisterAsync();
        for (var i = 0; i < 5; i++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await Client.LoginAsync("an@example.com", "Wrong#123")).StatusCode);

        var response = await Client.LoginAsync("an@example.com");

        await AssertInvalidCredentialsAsync(response);
    }

    [Fact]
    public async Task AUTH_LOGIN_06_seeded_admin_gets_admin_role()
    {
        await IdentitySeeder.SeedAsync(Factory.Services, "admin@test.local", "Admin#12345");

        var response = await Client.LoginAsync("admin@test.local", "Admin#12345");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.Equal(["Admin"], body!.User.Roles);
        Assert.Equal(["Admin"], new JsonWebToken(body.AccessToken).Claims.Where(c => c.Type == "role").Select(c => c.Value));
    }

    [Fact]
    public async Task AUTH_LOGIN_07_empty_fields_return_400()
    {
        var response = await Client.PostAsJsonAsync("/api/auth/login", new { email = "", password = "" });

        await RegisterTests.AssertValidationErrorAsync(response, "email", "password");
    }
}
