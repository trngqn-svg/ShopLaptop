using System.Text.Json.Serialization;

namespace ShopLaptop.Core.Orders;

// docs/domain-model.md#entities. Status is stored as a string.
[JsonConverter(typeof(JsonStringEnumConverter<OrderStatus>))]
public enum OrderStatus { Pending, Confirmed, Shipping, Delivered, Cancelled }

public class Order
{
    public int Id { get; set; }
    public string UserId { get; set; } = "";
    public OrderStatus Status { get; set; } = OrderStatus.Pending;
    public string ShippingName { get; set; } = "";
    public string ShippingPhone { get; set; } = "";
    public string ShippingAddress { get; set; } = "";
    public int? PromotionId { get; set; }
    public string? PromotionCode { get; set; } // a copy, like Discount: later changes to the code do not touch the order
    public decimal Discount { get; set; }
    public decimal Total { get; set; } // after the discount
    public DateTime CreatedAt { get; set; }
    public List<OrderItem> Items { get; set; } = [];
    public List<OrderStatusChange> StatusHistory { get; set; } = [];
}

// ProductName and UnitPrice are snapshots taken at order time (business rule 3).
public class OrderItem
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public int ProductId { get; set; }
    public string ProductName { get; set; } = "";
    public decimal UnitPrice { get; set; }
    public int Quantity { get; set; }
}
