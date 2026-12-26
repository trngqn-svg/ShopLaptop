namespace ShopLaptop.Core.Orders;

// docs/domain-model.md#entities. Append-only. Old orders lack steps, so Order.Status is the truth, not this.
public class OrderStatusChange
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public OrderStatus Status { get; set; }
    public string ActorId { get; set; } = "";
    public DateTime ChangedAt { get; set; }
}
