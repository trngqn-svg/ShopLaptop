using System.Text.Json.Serialization;
using ShopLaptop.Core.Catalog;

namespace ShopLaptop.Core.Reviews;

// docs/domain-model.md#entities. Moderation and deletion are independent; a review is public only when it is
// neither hidden nor deleted (business rules 9 and 10).
public class Review
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
    public string UserId { get; set; } = "";
    public int Rating { get; set; }
    public string? Comment { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public bool IsHidden { get; set; }
    public string? HiddenReason { get; set; }
    public DateTime? RecheckRequestedAt { get; set; }

    public DateTime? DeletedAt { get; set; }

    // Concurrency token, mapped to Postgres xmin.
    public uint Version { get; set; }
}

[JsonConverter(typeof(JsonStringEnumConverter<ModerationAction>))]
public enum ModerationAction { Hidden, Restored, RecheckRequested }

// Append-only history.
public class ReviewModeration
{
    public int Id { get; set; }
    public int ReviewId { get; set; }
    public ModerationAction Action { get; set; }
    public string? Reason { get; set; }
    public string ActorId { get; set; } = "";
    public DateTime CreatedAt { get; set; }
}
