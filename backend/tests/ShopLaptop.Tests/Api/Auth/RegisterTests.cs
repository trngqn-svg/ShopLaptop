using System.Net;
using System.Net.Http.Json;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using ShopLaptop.Core.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Auth;

public class RegisterTests(ApiFactory factory) : ApiTestBase(factory)
{
    private Task<long> UserCountAsync() => ScalarAsync<long>("""SELECT count(*) FROM "AspNetUsers" """);

    [Fact]
    public async Task AUTH_REGISTER_01_returns_200_with_auth_response_for_a_customer()
    {
        var response = await Client.RegisterAsync(AuthApi.RegisterBody());

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(body);
        Assert.False(string.IsNullOrEmpty(body.AccessToken));
        Assert.False(string.IsNullOrEmpty(body.User.Id));
        Assert.Equal("an@example.com", body.User.Email);
        Assert.Equal("Nguyen Van An", body.User.FullName);
        Assert.Equal(["Customer"], body.User.Roles);
        Assert.Equal(DateTimeKind.Utc, body.ExpiresAt.Kind);
        Assert.InRange(body.ExpiresAt, DateTime.UtcNow.AddMinutes(14), DateTime.UtcNow.AddMinutes(16));
    }

    [Fact]
    public async Task AUTH_REGISTER_02_access_token_is_a_valid_jwt_with_contract_claims()
    {
        var response = await Client.RegisterAsync(AuthApi.RegisterBody());
        var body = (await response.Content.ReadFromJsonAsync<AuthResponse>())!;

        var config = Factory.Services.GetRequiredService<IConfiguration>();
        var result = await new JsonWebTokenHandler().ValidateTokenAsync(body.AccessToken, new TokenValidationParameters
        {
            ValidIssuer = config["Jwt:Issuer"],
            ValidAudience = config["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["Jwt:Key"]!)),
            ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
        });
        Assert.True(result.IsValid, result.Exception?.Message);

        var jwt = new JsonWebToken(body.AccessToken);
        Assert.Equal(body.User.Id, jwt.Subject);
        Assert.Equal("an@example.com", jwt.GetClaim("email").Value);
        Assert.Equal(["Customer"], jwt.Claims.Where(c => c.Type == "role").Select(c => c.Value));
        Assert.False(string.IsNullOrEmpty(jwt.Id));
    }

    [Fact]
    public async Task AUTH_REGISTER_03_sets_secure_refresh_cookie_and_stores_only_its_hash()
    {
        var response = await Client.RegisterAsync(AuthApi.RegisterBody());

        var cookie = AuthApi.RefreshCookie(response);
        Assert.NotNull(cookie);
        var raw = cookie.Value.ToString();
        Assert.False(string.IsNullOrEmpty(raw));
        Assert.Equal("/api/auth", cookie.Path.ToString());
        Assert.True(cookie.Secure);
        Assert.True(cookie.HttpOnly);
        Assert.Equal(Microsoft.Net.Http.Headers.SameSiteMode.Strict, cookie.SameSite);
        Assert.NotNull(cookie.Expires);
        Assert.InRange(cookie.Expires.Value, DateTimeOffset.UtcNow.AddDays(7).AddMinutes(-2), DateTimeOffset.UtcNow.AddDays(7).AddMinutes(2));

        Assert.Equal(1L, await ScalarAsync<long>("""SELECT count(*) FROM "RefreshTokens" WHERE "TokenHash" = $1""", AuthApi.Sha256Hex(raw)));
        Assert.Equal(0L, await ScalarAsync<long>("""SELECT count(*) FROM "RefreshTokens" WHERE "TokenHash" = $1""", raw));
    }

    [Fact]
    public async Task AUTH_REGISTER_04_duplicate_email_any_case_returns_409()
    {
        (await Client.RegisterAsync(AuthApi.RegisterBody("an@example.com"))).EnsureSuccessStatusCode();

        var response = await Client.RegisterAsync(AuthApi.RegisterBody("AN@Example.com"));

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Equal("Email already registered.", problem!.Title);
        Assert.Equal(1L, await UserCountAsync());
    }

    [Fact]
    public async Task AUTH_REGISTER_05_invalid_email_returns_400()
    {
        var response = await Client.RegisterAsync(AuthApi.RegisterBody(email: "not-an-email"));

        await AssertValidationErrorAsync(response, "email");
        Assert.Equal(0L, await UserCountAsync());
    }

    [Fact]
    public async Task AUTH_REGISTER_06_weak_password_returns_400()
    {
        var response = await Client.RegisterAsync(AuthApi.RegisterBody(password: "abc"));

        await AssertValidationErrorAsync(response, "password");
        Assert.Equal(0L, await UserCountAsync());
    }

    [Fact]
    public async Task AUTH_REGISTER_07_blank_full_name_returns_400()
    {
        var response = await Client.RegisterAsync(AuthApi.RegisterBody(fullName: "   "));

        await AssertValidationErrorAsync(response, "fullName");
        Assert.Equal(0L, await UserCountAsync());
    }

    [Fact]
    public async Task AUTH_REGISTER_08_roles_in_body_are_ignored()
    {
        var response = await Client.RegisterAsync(new
        {
            email = "an@example.com", password = AuthApi.Password, fullName = "Nguyen Van An", roles = new[] { "Admin" },
        });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.Equal(["Customer"], body!.User.Roles);
        Assert.Equal(0L, await ScalarAsync<long>("""
            SELECT count(*) FROM "AspNetUserRoles" ur JOIN "AspNetRoles" r ON r."Id" = ur."RoleId"
            WHERE ur."UserId" = $1 AND r."Name" = 'Admin'
            """, body.User.Id));
    }

    internal static async Task AssertValidationErrorAsync(HttpResponseMessage response, params string[] fields)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>();
        foreach (var field in fields)
            Assert.True(problem!.Errors.ContainsKey(field), $"errors.{field} missing; got: {string.Join(", ", problem.Errors.Keys)}");
    }

    [Fact]
    public async Task AUTH_REGISTER_09_new_user_has_null_phone_and_avatar()
    {
        var response = await Client.RegisterAsync(AuthApi.RegisterBody());

        var user = (await response.Content.ReadFromJsonAsync<System.Text.Json.JsonElement>()).GetProperty("user");
        Assert.Equal(System.Text.Json.JsonValueKind.Null, user.GetProperty("phoneNumber").ValueKind);
        Assert.Equal(System.Text.Json.JsonValueKind.Null, user.GetProperty("avatar").ValueKind);
    }
}
