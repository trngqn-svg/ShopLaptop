namespace ShopLaptop.Core.Auth;

// docs/domain-model.md#entities. A JPEG in its own table, so reading users does not read pictures.
public class UserAvatar
{
    public const int MaxBytes = 65536;
    private const string DataUrlPrefix = "data:image/jpeg;base64,";

    public string UserId { get; set; } = "";
    public byte[] Image { get; set; } = [];

    public static string ToDataUrl(byte[] image) => DataUrlPrefix + Convert.ToBase64String(image);

    /// <summary>The bytes of a JPEG data URL, or null when it is something else or too large.</summary>
    public static byte[]? FromDataUrl(string dataUrl)
    {
        // The length check comes first, so a huge body is never decoded.
        if (!dataUrl.StartsWith(DataUrlPrefix, StringComparison.Ordinal) || dataUrl.Length > DataUrlPrefix.Length + (MaxBytes + 2) / 3 * 4)
            return null;
        var buffer = new byte[MaxBytes + 2];
        if (!Convert.TryFromBase64Chars(dataUrl.AsSpan(DataUrlPrefix.Length), buffer, out var length) || length > MaxBytes) return null;
        return buffer.AsSpan(0, length).StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF]) ? buffer[..length] : null;
    }
}
