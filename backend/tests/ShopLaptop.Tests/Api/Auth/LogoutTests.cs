using System.Net;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Auth;

public class LogoutTests(ApiFactory factory) : ApiTestBase(factory)
{
    [Fact]
    public async Task AUTH_LOGOUT_01_revokes_the_token_and_clears_the_cookie()
    {
        var value = await Client.RegisterAndLoginAsync();

        var response = await Client.LogoutAsync(value);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        AuthApi.AssertCookieCleared(response);
        var revokedAt = await ScalarAsync<DateTime?>(
            """SELECT "RevokedAt" FROM "RefreshTokens" WHERE "TokenHash" = $1""", AuthApi.Sha256Hex(value));
        Assert.NotNull(revokedAt);
    }

    [Fact]
    public async Task AUTH_LOGOUT_02_without_cookie_returns_204()
    {
        var response = await Client.LogoutAsync(null);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }
}
