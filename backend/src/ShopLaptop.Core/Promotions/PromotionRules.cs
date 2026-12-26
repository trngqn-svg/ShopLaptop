using System.Diagnostics.CodeAnalysis;
using System.Text.RegularExpressions;
using ShopLaptop.Core.Catalog;
using ShopLaptop.Core.Common;
using ShopLaptop.Core.Exceptions;

namespace ShopLaptop.Core.Promotions;

// Rules from docs/api/promotions.md#shared-behaviour.
public static partial class PromotionRules
{
    public const int MaxCodeLength = 20;
    public const int MaxSearchLength = 100;

    [GeneratedRegex(@"^[A-Z0-9-]{3,20}\z")]
    private static partial Regex CodePattern();

    /// <summary>The stored form of a code, or null when no code can look like this.</summary>
    public static string? NormalizeCode(string? code)
    {
        var clean = code?.Trim().ToUpperInvariant() ?? "";
        return CodePattern().IsMatch(clean) ? clean : null;
    }

    /// <summary>Checks the settings and copies them to the promotion. Adds to errors instead when something is wrong.</summary>
    public static void Apply(UpdatePromotionRequest r, Promotion promotion, Dictionary<string, string[]> errors)
    {
        var isAmount = r.Type == nameof(PromotionType.Amount);
        if (!isAmount && r.Type != nameof(PromotionType.Percent)) errors["type"] = ["type must be Percent or Amount."];
        else if (isAmount && !ProductRules.IsMoney(r.Value)) errors["value"] = [ProductRules.MoneyMessage];
        else if (!isAmount && (r.Value is not (>= 1 and <= 100) || decimal.Truncate(r.Value.Value) != r.Value))
            errors["value"] = ["A percentage must be a whole number from 1 to 100."];

        if (r.MaxDiscount is not null)
        {
            if (isAmount) errors["maxDiscount"] = ["Only a percentage can have a maximum discount."];
            else if (!ProductRules.IsMoney(r.MaxDiscount)) errors["maxDiscount"] = [ProductRules.MoneyMessage];
        }
        if (r.MinSubtotal is not null && !ProductRules.IsMoney(r.MinSubtotal)) errors["minSubtotal"] = [ProductRules.MoneyMessage];
        if (r.UsageLimit < 1) errors["usageLimit"] = ["The limit must be at least 1."];
        if (r.IsActive is null) errors["isActive"] = ["isActive is required."];
        var (startsAt, endsAt) = DateWindow.ToUtc(r.StartsAt, r.EndsAt, errors);
        if (errors.Count > 0) return;

        promotion.Type = isAmount ? PromotionType.Amount : PromotionType.Percent;
        promotion.Value = r.Value!.Value;
        promotion.MaxDiscount = r.MaxDiscount;
        promotion.MinSubtotal = r.MinSubtotal;
        promotion.StartsAt = startsAt;
        promotion.EndsAt = endsAt;
        promotion.UsageLimit = r.UsageLimit;
        promotion.IsActive = r.IsActive!.Value;
    }

    /// <summary>Checks the conditions in the contract's order.</summary>
    /// <exception cref="PromotionNotUsableException">the first condition that fails</exception>
    public static void EnsureUsable([NotNull] Promotion? p, bool alreadyUsed, decimal subtotal, DateTime now)
    {
        if (p is null || !p.IsActive || p.StartsAt > now) throw new PromotionNotUsableException(PromotionBlock.Unknown);
        if (p.EndsAt <= now) throw new PromotionNotUsableException(PromotionBlock.Expired);
        if (p.UsedCount >= p.UsageLimit) throw new PromotionNotUsableException(PromotionBlock.UsedUp);
        if (alreadyUsed) throw new PromotionNotUsableException(PromotionBlock.AlreadyUsed);
        if (subtotal < p.MinSubtotal) throw new PromotionNotUsableException(PromotionBlock.MinimumNotMet, p.MinSubtotal);
    }

    public static decimal Discount(Promotion p, decimal subtotal)
        => p.Type == PromotionType.Amount
            ? Math.Min(p.Value, subtotal)
            : Math.Min(decimal.Floor(subtotal * p.Value / 100), p.MaxDiscount ?? subtotal);

    /// <exception cref="ValidationException">errors.page, pageSize, q, status</exception>
    public static PromotionStatus? EnsureValid(PromotionQuery q)
    {
        new PageQuery(q.Page, q.PageSize).EnsureValid();
        var errors = new Dictionary<string, string[]>();
        if (q.Q?.Trim().Length > MaxSearchLength) errors["q"] = [$"q must be at most {MaxSearchLength} characters."];
        var names = Enum.GetNames<PromotionStatus>();
        if (q.Status is not null && !names.Contains(q.Status)) errors["status"] = [$"status must be one of: {string.Join(", ", names)}."];
        if (errors.Count > 0) throw new ValidationException(errors);
        return q.Status is null ? null : Enum.Parse<PromotionStatus>(q.Status);
    }
}
