using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Net.Http.Headers;

namespace ShopLaptop.Tests.Api.Auth;

// Test helpers for docs/api/auth.md.
public static class AuthApi
{
    public const string CookieName = "refreshToken";
    public const string Password = "Secret#123";

    public static object RegisterBody(string email = "an@example.com", string password = Password, string fullName = "Nguyen Van An")
        => new { email, password, fullName };

    public static Task<HttpResponseMessage> RegisterAsync(this HttpClient client, object body)
        => client.PostAsJsonAsync("/api/auth/register", body);

    public static Task<HttpResponseMessage> LoginAsync(this HttpClient client, string email, string password = Password)
        => client.PostAsJsonAsync("/api/auth/login", new { email, password });

    public static Task<HttpResponseMessage> RefreshAsync(this HttpClient client, string? cookieValue)
        => client.SendAsync(WithCookie("/api/auth/refresh", cookieValue));

    public static Task<HttpResponseMessage> LogoutAsync(this HttpClient client, string? cookieValue)
        => client.SendAsync(WithCookie("/api/auth/logout", cookieValue));

    // Registers a user and returns the raw refresh-token cookie value from a separate login.
    public static async Task<string> RegisterAndLoginAsync(this HttpClient client, string email = "an@example.com")
    {
        (await client.RegisterAsync(RegisterBody(email))).EnsureSuccessStatusCode();
        var login = await client.LoginAsync(email);
        login.EnsureSuccessStatusCode();
        return RefreshCookie(login)!.Value.ToString();
    }

    public static SetCookieHeaderValue? RefreshCookie(HttpResponseMessage response)
        => response.Headers.TryGetValues(HeaderNames.SetCookie, out var values)
            ? SetCookieHeaderValue.ParseList(values.ToList()).SingleOrDefault(c => c.Name == CookieName)
            : null;

    public static void AssertCookieCleared(HttpResponseMessage response)
    {
        var cookie = RefreshCookie(response);
        Assert.NotNull(cookie);
        Assert.Equal("", cookie.Value.ToString());
        Assert.Equal("/api/auth", cookie.Path.ToString());
        Assert.NotNull(cookie.Expires);
        Assert.True(cookie.Expires < DateTimeOffset.UtcNow);
    }

    public static string Sha256Hex(string value)
        => Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(value)));

    private static HttpRequestMessage WithCookie(string url, string? cookieValue)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, url);
        if (cookieValue is not null) request.Headers.Add(HeaderNames.Cookie, $"{CookieName}={cookieValue}");
        return request;
    }
}
