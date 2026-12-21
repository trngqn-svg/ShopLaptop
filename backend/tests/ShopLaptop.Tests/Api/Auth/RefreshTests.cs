using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Auth;

public class RefreshTests(ApiFactory factory) : ApiTestBase(factory)
{
    private static async Task AssertInvalidRefreshAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Equal("Invalid refresh token.", problem!.Title);
        AuthApi.AssertCookieCleared(response);
    }

    [Fact]
    public async Task AUTH_REFRESH_01_valid_cookie_returns_200_and_rotates_the_cookie()
    {
        var oldValue = await Client.RegisterAndLoginAsync();

        var response = await Client.RefreshAsync(oldValue);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.Equal("an@example.com", body!.User.Email);
        Assert.False(string.IsNullOrEmpty(body.AccessToken));
        var newCookie = AuthApi.RefreshCookie(response);
        Assert.NotNull(newCookie);
        Assert.False(string.IsNullOrEmpty(newCookie.Value.ToString()));
        Assert.NotEqual(oldValue, newCookie.Value.ToString());
    }

    [Fact]
    public async Task AUTH_REFRESH_02_reusing_a_rotated_token_returns_401_and_revokes_the_new_one()
    {
        var first = await Client.RegisterAndLoginAsync();
        var rotated = await Client.RefreshAsync(first);
        Assert.Equal(HttpStatusCode.OK, rotated.StatusCode);
        var second = AuthApi.RefreshCookie(rotated)!.Value.ToString();

        var reuse = await Client.RefreshAsync(first);

        await AssertInvalidRefreshAsync(reuse);
        await AssertInvalidRefreshAsync(await Client.RefreshAsync(second));
    }

    [Fact]
    public async Task AUTH_REFRESH_03_no_cookie_returns_401()
    {
        var response = await Client.RefreshAsync(null);

        await AssertInvalidRefreshAsync(response);
    }

    [Fact]
    public async Task AUTH_REFRESH_04_expired_token_returns_401()
    {
        var value = await Client.RegisterAndLoginAsync();
        Assert.Equal(1, await ExecuteAsync(
            """UPDATE "RefreshTokens" SET "ExpiresAt" = now() - interval '1 minute' WHERE "TokenHash" = $1""",
            AuthApi.Sha256Hex(value)));

        var response = await Client.RefreshAsync(value);

        await AssertInvalidRefreshAsync(response);
    }

    [Fact]
    public async Task AUTH_REFRESH_05_logged_out_token_returns_401()
    {
        var value = await Client.RegisterAndLoginAsync();
        Assert.Equal(HttpStatusCode.NoContent, (await Client.LogoutAsync(value)).StatusCode);

        var response = await Client.RefreshAsync(value);

        await AssertInvalidRefreshAsync(response);
    }
}
