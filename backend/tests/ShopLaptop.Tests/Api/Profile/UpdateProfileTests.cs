using System.Net;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Profile;

public class UpdateProfileTests(ApiFactory factory) : ProfileTestBase(factory)
{
    private static readonly object ValidBody = new { fullName = "New Name", phoneNumber = "0901234567" };

    [Fact]
    public async Task PRF_UPDATE_01_saves_the_trimmed_name_and_compact_phone()
    {
        var token = await NewUserAsync();

        var user = await UserAsync(await PutAsync(ProfilePath, token, new { fullName = "  New Name ", phoneNumber = "090 123-4567" }));

        Assert.Equal(("New Name", "0901234567", Email), (user.FullName, user.PhoneNumber, user.Email));
        Assert.Equal(["Customer"], user.Roles);
        var next = await LoginUserAsync();
        Assert.Equal(("New Name", "0901234567"), (next.FullName, next.PhoneNumber));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("  ")]
    public async Task PRF_UPDATE_02_null_or_blank_phone_clears_it(string? phoneNumber)
    {
        var token = await NewUserAsync();
        Assert.Equal("0901234567", (await UserAsync(await PutAsync(ProfilePath, token, ValidBody))).PhoneNumber);

        var user = await UserAsync(await PutAsync(ProfilePath, token, new { fullName = "New Name", phoneNumber }));

        Assert.Null(user.PhoneNumber);
        Assert.Null((await LoginUserAsync()).PhoneNumber);
    }

    [Fact]
    public async Task PRF_UPDATE_03_blank_or_long_name_returns_400()
    {
        var token = await NewUserAsync();

        foreach (var fullName in new[] { "   ", new string('a', 201) })
            await AssertInvalidAsync(await PutAsync(ProfilePath, token, new { fullName, phoneNumber = "0901234567" }), "fullName");

        var user = await LoginUserAsync();
        Assert.Equal("Nguyen Van An", user.FullName);
        Assert.Null(user.PhoneNumber);
    }

    [Fact]
    public async Task PRF_UPDATE_04_invalid_phone_returns_400()
    {
        var token = await NewUserAsync();

        await AssertInvalidAsync(await PutAsync(ProfilePath, token, new { fullName = "New Name", phoneNumber = "12345" }), "phoneNumber");

        Assert.Equal("Nguyen Van An", (await LoginUserAsync()).FullName);
    }

    [Fact]
    public async Task PRF_UPDATE_05_email_and_roles_in_the_body_are_ignored()
    {
        var token = await NewUserAsync();

        await UserAsync(await PutAsync(ProfilePath, token, new { fullName = "New Name", email = "x@example.com", roles = new[] { "Admin" } }));

        var user = await LoginUserAsync();
        Assert.Equal(("New Name", Email), (user.FullName, user.Email));
        Assert.Equal(["Customer"], user.Roles);
    }

    [Fact]
    public async Task PRF_UPDATE_06_other_users_are_unchanged()
    {
        var token = await NewUserAsync();
        await NewUserAsync("binh@example.com");

        await UserAsync(await PutAsync(ProfilePath, token, ValidBody));

        var other = await LoginUserAsync("binh@example.com");
        Assert.Equal("Nguyen Van An", other.FullName);
        Assert.Null(other.PhoneNumber);
    }

    [Fact]
    public async Task PRF_UPDATE_07_no_token_returns_401()
        => Assert.Equal(HttpStatusCode.Unauthorized, (await PutAsync(ProfilePath, null, ValidBody)).StatusCode);

    [Fact]
    public async Task PRF_UPDATE_08_deleted_user_returns_401()
    {
        var token = await NewUserAsync();
        Assert.Equal(1, await ExecuteAsync("""DELETE FROM "AspNetUsers" WHERE "Email" = $1""", Email));

        Assert.Equal(HttpStatusCode.Unauthorized, (await PutAsync(ProfilePath, token, ValidBody)).StatusCode);
    }
}
