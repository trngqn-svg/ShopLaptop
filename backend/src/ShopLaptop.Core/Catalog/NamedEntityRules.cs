using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using ShopLaptop.Core.Exceptions;

namespace ShopLaptop.Core.Catalog;

public static partial class NamedEntityRules
{
    public const int MaxNameLength = 100;

    /// <summary>Trims and validates a name, and returns it with its slug.</summary>
    /// <exception cref="ValidationException">errors.name when blank, too long or the slug is empty</exception>
    public static (string Name, string Slug) Normalize(string? rawName)
    {
        var name = rawName?.Trim() ?? "";
        string? error = name.Length == 0 ? "Name is required."
            : name.Length > MaxNameLength ? $"Name must be at most {MaxNameLength} characters."
            : null;
        var slug = error is null ? Slugify(name) : "";
        if (error is null && slug.Length == 0) error = "Name must contain a letter or a digit.";
        if (error is not null) throw new ValidationException(new Dictionary<string, string[]> { ["name"] = [error] });
        return (name, slug);
    }

    // lowercase → đ to d → strip diacritics → runs of non [a-z0-9] become "-" → trim "-".
    public static string Slugify(string name)
    {
        var decomposed = name.ToLowerInvariant().Replace('đ', 'd').Normalize(NormalizationForm.FormD);
        var ascii = new StringBuilder(decomposed.Length);
        foreach (var c in decomposed)
            if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark) ascii.Append(c);
        return NonSlugChars().Replace(ascii.ToString(), "-").Trim('-');
    }

    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex NonSlugChars();
}
