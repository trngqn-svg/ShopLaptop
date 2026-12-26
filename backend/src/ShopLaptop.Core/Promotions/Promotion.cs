using System.Text.Json.Serialization;

namespace ShopLaptop.Core.Promotions;

[JsonConverter(typeof(JsonStringEnumConverter<PromotionType>))]
public enum PromotionType { Percent, Amount }

[JsonConverter(typeof(JsonStringEnumConverter<PromotionStatus>))]
public enum PromotionStatus { Disabled, Expired, Scheduled, UsedUp, Active }

// Why a code cannot be used: the reasonCode of docs/api/promotions.md#shared-behaviour.
public enum PromotionBlock { Unknown, Expired, UsedUp, AlreadyUsed, MinimumNotMet }

// docs/domain-model.md#entities. Type is stored as a string.
public class Promotion
{
    public int Id { get; set; }
    public string Code { get; set; } = "";
    public PromotionType Type { get; set; }
    public decimal Value { get; set; }
    public decimal? MaxDiscount { get; set; }
    public decimal? MinSubtotal { get; set; }
    public DateTime? StartsAt { get; set; }
    public DateTime? EndsAt { get; set; }
    public int? UsageLimit { get; set; }
    public int UsedCount { get; set; } // orders with the code that are not cancelled; changed only together with an order
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
}
