using System.Text.RegularExpressions;

namespace ShopLaptop.Core.AiInsights;

// "4070", "RTX 4070" and "NVIDIA GeForce RTX 4070 Laptop GPU" are one card (docs/api/ai-insights.md).
public static partial class GpuName
{
    public static readonly IEqualityComparer<string> Comparer =
        EqualityComparer<string>.Create((a, b) => Key(a!) == Key(b!), name => Key(name).GetHashCode());

    public static bool HasSeries(string name) => Series().IsMatch(name);

    private static string Key(string name)
    {
        var key = Noise().Replace(name, "");
        return (key.Length > 0 ? key : name).ToLowerInvariant();
    }

    [GeneratedRegex(@"nvidia|geforce|amd|radeon|rtx|gtx|rx|laptop|gpu|[\s-]", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex Noise();

    [GeneratedRegex("rtx|gtx|rx", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex Series();
}
