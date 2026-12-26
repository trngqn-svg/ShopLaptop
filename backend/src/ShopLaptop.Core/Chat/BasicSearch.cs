using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace ShopLaptop.Core.Chat;

// Turns a visitor's words into product filters without AI. The word list is in docs/api/chat.md#when-gemini-fails.
public static partial class BasicSearch
{
    private const decimal Million = 1_000_000;

    private static readonly (string Word, string Category)[] Uses =
        [("game", "Gaming"), ("văn phòng", "Ultrabook"), ("mỏng nhẹ", "Ultrabook"), ("office", "Ultrabook")];

    /// <summary>Null when nothing in the message is recognised.</summary>
    public static ProductSearch? Read(string message, IReadOnlyList<string> brands, IReadOnlyList<string> categories)
    {
        var text = Normal(message);
        var uses = Uses.Where(u => HasWord(text, u.Word)).Select(u => u.Category).ToList();
        string[] brand = [.. brands.Where(name => HasWord(text, name))];
        string[] category = [.. categories.Where(name => HasWord(text, name) || uses.Contains(name, StringComparer.OrdinalIgnoreCase))];
        string[] gpu = [.. Gpu().Matches(text).Select(m => $"{m.Groups[1].Value} {m.Groups[2].Value}").Distinct()];
        var gigabytes = Gigabytes().Matches(text).Select(m => int.Parse(m.Groups[1].Value, CultureInfo.InvariantCulture)).Distinct().ToList();
        int[] ram = [.. gigabytes.Where(gb => gb is 8 or 16 or 32 or 64)];
        int[] storage = [.. gigabytes.Where(gb => gb is 256 or 512),
            .. Terabytes().Matches(text).Select(m => m.Groups[1].Value == "1" ? 1024 : 2048).Distinct()];
        var (min, max) = Prices(text);

        if (brand.Length + category.Length + gpu.Length + ram.Length + storage.Length == 0 && min is null && max is null) return null;
        return new ProductSearch
        {
            Brand = brand, Category = category, Gpu = gpu, RamGb = ram, StorageGb = storage,
            MinPrice = min, MaxPrice = max, Sort = max is null ? "newest" : "price_desc",
        };
    }

    private static (decimal? Min, decimal? Max) Prices(string text)
    {
        var amounts = Amount().Matches(text).Select(m => (Value: ToVnd(m), IsMin: m.Groups["min"].Success)).Where(a => a.Value > 0).ToList();
        return amounts switch
        {
            [] => (null, null),
            [var (value, isMin)] => isMin ? (value, null) : (null, value),
            _ => (amounts.Min(a => a.Value), amounts.Max(a => a.Value)),
        };
    }

    private static decimal ToVnd(Match m) => m.Groups["full"].Success
        ? decimal.Parse(m.Groups["full"].Value.Replace(".", "").Replace(",", ""), CultureInfo.InvariantCulture)
        : decimal.Parse(m.Groups["millions"].Value.Replace(',', '.'), CultureInfo.InvariantCulture) * Million;

    // Some keyboards send "ệ" as separate characters.
    private static string Normal(string text) => text.Normalize(NormalizationForm.FormC).ToLowerInvariant();

    private static bool HasWord(string text, string word)
        => Regex.IsMatch(text, $@"(?<![\p{{L}}\p{{N}}]){Regex.Escape(Normal(word))}(?![\p{{L}}\p{{N}}])");

    // A full amount, a number with a unit, or the first number of a range such as "20-30 triệu".
    [GeneratedRegex("""
        (?<min>(?<!\p{L})(?:trên|từ|over|above|from)\s+)?
        (?<![\d.,\p{L}])
        (?:
          (?<full>[1-9]\d{0,2}(?:[.,]\d{3}){2,3}|[1-9]\d{6,9})(?!\d|[.,]\d)
          |
          (?<millions>\d{1,3}(?:[.,]\d{1,2})?)\s*
          (?:
            (?:triệu|tr|million|m)(?!\p{L})
            |
            (?=(?:-|–|đến|tới|to)\s*\d{1,3}(?:[.,]\d{1,2})?\s*(?:triệu|tr|million|m)(?!\p{L}))
          )
        )
        """, RegexOptions.IgnorePatternWhitespace)]
    private static partial Regex Amount();

    [GeneratedRegex(@"(?<!\p{L})(rtx|gtx)[\s-]*(\d{4})(?!\d)")]
    private static partial Regex Gpu();

    [GeneratedRegex(@"(?<![\d.,])(\d{1,3})\s*gb(?!\p{L})")]
    private static partial Regex Gigabytes();

    [GeneratedRegex(@"(?<![\d.,])([12])\s*tb(?!\p{L})")]
    private static partial Regex Terabytes();
}
