using System.Net;
using System.Net.Http.Json;
using ShopLaptop.Core.Auth;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Profile;

public class ChangePasswordTests(ApiFactory factory) : ProfileTestBase(factory)
{
    private const string NewPassword = "Better#456";

    private Task<HttpResponseMessage> ChangeAsync(string? token, string currentPassword = AuthApi.Password, string newPassword = NewPassword)
        => PutAsync(PasswordPath, token, new { currentPassword, newPassword });

    private async Task AssertLoginAsync(HttpStatusCode expected, string password)
        => Assert.Equal(expected, (await Client.LoginAsync(Email, password)).StatusCode);

    private Task<long> RevokedCountAsync()
        => ScalarAsync<long>("""SELECT count(*) FROM "RefreshTokens" WHERE "RevokedAt" IS NOT NULL""");

    [Fact]
    public async Task PRF_PASSWORD_01_changes_the_password_and_starts_a_new_session()
    {
        var token = await NewUserAsync();

        var response = await ChangeAsync(token);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.Equal(Email, body!.User.Email);
        Assert.False(string.IsNullOrEmpty(body.AccessToken));
        var cookie = AuthApi.RefreshCookie(response);
        Assert.NotNull(cookie);
        Assert.Equal("/api/auth", cookie.Path.ToString());
        Assert.True(cookie.HttpOnly && cookie.Secure);
        await AssertLoginAsync(HttpStatusCode.OK, NewPassword);
        await AssertLoginAsync(HttpStatusCode.Unauthorized, AuthApi.Password);
    }

    [Fact]
    public async Task PRF_PASSWORD_02_ends_every_other_session()
    {
        var token = await NewUserAsync(); // device 1
        Assert.Equal(HttpStatusCode.OK, (await Client.LoginAsync(Email)).StatusCode); // device 2

        var response = await ChangeAsync(token);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(2, await RevokedCountAsync());
        var refreshed = await Client.RefreshAsync(AuthApi.RefreshCookie(response)!.Value.ToString());
        Assert.Equal(HttpStatusCode.OK, refreshed.StatusCode);
    }

    [Fact]
    public async Task PRF_PASSWORD_03_wrong_current_password_returns_400()
    {
        var token = await NewUserAsync();

        var response = await ChangeAsync(token, currentPassword: "Wrong#123");

        await AssertInvalidAsync(response, "currentPassword");
        Assert.Null(AuthApi.RefreshCookie(response));
        Assert.Equal(0, await RevokedCountAsync());
        await AssertLoginAsync(HttpStatusCode.OK, AuthApi.Password);
    }

    [Fact]
    public async Task PRF_PASSWORD_04_weak_new_password_returns_400()
    {
        var token = await NewUserAsync();

        await AssertInvalidAsync(await ChangeAsync(token, newPassword: "abc"), "newPassword");

        await AssertLoginAsync(HttpStatusCode.OK, AuthApi.Password);
    }

    [Fact]
    public async Task PRF_PASSWORD_05_empty_fields_return_400()
        => await AssertInvalidAsync(await ChangeAsync(await NewUserAsync(), "", ""), "currentPassword", "newPassword");

    [Fact]
    public async Task PRF_PASSWORD_06_five_wrong_tries_lock_the_change()
    {
        var token = await NewUserAsync();
        for (var i = 0; i < 5; i++)
            await AssertInvalidAsync(await ChangeAsync(token, currentPassword: "Wrong#123"), "currentPassword");

        await AssertInvalidAsync(await ChangeAsync(token), "currentPassword");

        await ExecuteAsync("""UPDATE "AspNetUsers" SET "LockoutEnd" = NULL""");
        await AssertLoginAsync(HttpStatusCode.OK, AuthApi.Password);
    }

    [Fact]
    public async Task PRF_PASSWORD_07_no_token_returns_401()
        => Assert.Equal(HttpStatusCode.Unauthorized, (await ChangeAsync(null)).StatusCode);
}
