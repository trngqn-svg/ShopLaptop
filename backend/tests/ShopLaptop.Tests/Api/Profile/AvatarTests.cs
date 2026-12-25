using System.Net;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Profile;

// Operations setAvatar and deleteAvatar.
public class AvatarTests(ApiFactory factory) : ProfileTestBase(factory)
{
    private const string JpegPrefix = "data:image/jpeg;base64,";

    // Only the signature is checked, so the rest can be any bytes.
    private static byte[] JpegBytes(int length = 200, byte fill = 1)
    {
        var bytes = new byte[length];
        Array.Fill(bytes, fill);
        new byte[] { 0xFF, 0xD8, 0xFF, 0xE0 }.CopyTo(bytes, 0);
        return bytes;
    }

    private static string Jpeg(int length = 200, byte fill = 1) => JpegPrefix + Convert.ToBase64String(JpegBytes(length, fill));

    private Task<long> CountAsync() => ScalarAsync<long>("""SELECT count(*) FROM "UserAvatars" """);

    [Fact]
    public async Task PRF_AVATAR_01_stores_the_picture()
    {
        var token = await NewUserAsync();

        var user = await UserAsync(await PutAsync(AvatarPath, token, new { image = Jpeg(65536) }));

        Assert.Equal(Jpeg(65536), user.Avatar);
        Assert.Equal(Jpeg(65536), (await LoginUserAsync()).Avatar);
    }

    [Fact]
    public async Task PRF_AVATAR_02_replaces_the_old_picture()
    {
        var token = await NewUserAsync();
        await UserAsync(await PutAsync(AvatarPath, token, new { image = Jpeg(fill: 1) }));

        var user = await UserAsync(await PutAsync(AvatarPath, token, new { image = Jpeg(fill: 2) }));

        Assert.Equal(Jpeg(fill: 2), user.Avatar);
        Assert.Equal(1, await CountAsync());
    }

    [Fact]
    public async Task PRF_AVATAR_03_anything_but_a_jpeg_returns_400()
    {
        var token = await NewUserAsync();
        var png = Convert.ToBase64String([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3, 4]);

        foreach (var image in new[] { "data:image/png;base64," + png, JpegPrefix + png, JpegPrefix + "not base64!" })
            await AssertInvalidAsync(await PutAsync(AvatarPath, token, new { image }), "image");

        Assert.Equal(0, await CountAsync());
    }

    [Fact]
    public async Task PRF_AVATAR_04_too_large_returns_400()
    {
        var token = await NewUserAsync();

        await AssertInvalidAsync(await PutAsync(AvatarPath, token, new { image = Jpeg(65537) }), "image");

        Assert.Equal(0, await CountAsync());
    }

    [Fact]
    public async Task PRF_AVATAR_05_no_token_returns_401()
        => Assert.Equal(HttpStatusCode.Unauthorized, (await PutAsync(AvatarPath, null, new { image = Jpeg() })).StatusCode);

    [Fact]
    public async Task PRF_AVATARDEL_01_removes_the_picture_and_is_idempotent()
    {
        var token = await NewUserAsync();
        await UserAsync(await PutAsync(AvatarPath, token, new { image = Jpeg() }));

        for (var i = 0; i < 2; i++)
            Assert.Equal(HttpStatusCode.NoContent, (await SendAsync(HttpMethod.Delete, AvatarPath, token)).StatusCode);

        Assert.Null((await LoginUserAsync()).Avatar);
    }

    [Fact]
    public async Task PRF_AVATARDEL_02_no_token_returns_401()
        => Assert.Equal(HttpStatusCode.Unauthorized, (await SendAsync(HttpMethod.Delete, AvatarPath, null)).StatusCode);
}
