using System.Text.RegularExpressions;
using ShopLaptop.Core.Exceptions;

namespace ShopLaptop.Core.Orders;

// Rules from docs/api/orders.md#shared-behaviour. Product existence and stock are checked by the service.
public static partial class OrderRules
{
    public const int MaxLines = 20;
    public const int MaxQuantity = 99;

    public sealed record Line(int Index, int ProductId, int Quantity);
    public sealed record Clean(string ShippingName, string ShippingPhone, string ShippingAddress, List<Line> Lines);

    private static readonly Dictionary<OrderStatus, OrderStatus[]> Transitions = new()
    {
        [OrderStatus.Pending] = [OrderStatus.Confirmed, OrderStatus.Cancelled],
        [OrderStatus.Confirmed] = [OrderStatus.Shipping, OrderStatus.Cancelled],
        [OrderStatus.Shipping] = [OrderStatus.Delivered],
        [OrderStatus.Delivered] = [],
        [OrderStatus.Cancelled] = [],
    };

    public static bool CanMove(OrderStatus from, OrderStatus to) => Transitions[from].Contains(to);

    /// <summary>Checks every field and line. Returns the cleaned values, or null with the errors filled in.</summary>
    public static Clean? Normalize(CreateOrderRequest r, Dictionary<string, string[]> errors)
    {
        var name = r.ShippingName?.Trim() ?? "";
        if (name.Length is 0 or > 200) errors["shippingName"] = ["Shipping name must be 1-200 characters."];
        var address = r.ShippingAddress?.Trim() ?? "";
        if (address.Length is 0 or > 500) errors["shippingAddress"] = ["Shipping address must be 1-500 characters."];
        var phone = PhoneSeparators().Replace(r.ShippingPhone?.Trim() ?? "", "");
        if (!Phone().IsMatch(phone)) errors["shippingPhone"] = ["Phone must be an optional + and 9-15 digits."];

        var items = r.Items ?? [];
        var lines = new List<Line>();
        if (items.Count is 0 or > MaxLines) errors["items"] = [$"An order has 1-{MaxLines} lines."];
        for (var i = 0; i < items.Count; i++)
        {
            if (items[i]?.ProductId is not { } productId) { errors[$"items[{i}].productId"] = ["productId is required."]; continue; }
            if (items[i]!.Quantity is not (>= 1 and <= MaxQuantity))
            {
                errors[$"items[{i}].quantity"] = [$"Quantity must be 1-{MaxQuantity}."];
                continue;
            }
            lines.Add(new Line(i, productId, items[i]!.Quantity!.Value));
        }
        if (items.Where(l => l?.ProductId is not null).GroupBy(l => l!.ProductId).Any(g => g.Count() > 1))
            errors["items"] = ["Each product may appear in one line only."];

        return errors.Count > 0 ? null : new Clean(name, phone, address, lines);
    }

    /// <exception cref="ValidationException">errors.status when missing or not one of the five names</exception>
    public static OrderStatus ParseStatus(string? value)
        => Enum.GetNames<OrderStatus>().Contains(value) ? Enum.Parse<OrderStatus>(value!)
            : throw new ValidationException(new Dictionary<string, string[]>
            {
                ["status"] = [$"status must be one of: {string.Join(", ", Enum.GetNames<OrderStatus>())}."],
            });

    [GeneratedRegex(@"[\s.\-]")]
    private static partial Regex PhoneSeparators();

    [GeneratedRegex(@"^\+?[0-9]{9,15}$")]
    private static partial Regex Phone();
}
