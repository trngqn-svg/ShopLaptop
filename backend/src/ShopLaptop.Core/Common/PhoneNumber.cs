using System.Text.RegularExpressions;

namespace ShopLaptop.Core.Common;

public static partial class PhoneNumber
{
    public const string Rule = "Phone must be an optional + and 9-15 digits.";

    /// <summary>The compact form without spaces, dots and dashes, or null when it is not a phone number.</summary>
    public static string? Normalize(string? value)
    {
        var phone = Compact(value ?? "");
        return Valid().IsMatch(phone) ? phone : null;
    }

    /// <summary>The text without spaces, dots and dashes, whether or not it is a phone number.</summary>
    public static string Compact(string value) => Separators().Replace(value, "");

    [GeneratedRegex(@"[\s.\-]")]
    private static partial Regex Separators();

    [GeneratedRegex(@"^\+?[0-9]{9,15}$")]
    private static partial Regex Valid();
}
