namespace ShopLaptop.Core.Chat;

// Anonymous facts about answered messages (docs/api/chat.md#what-is-recorded).
// Never add the visitor's words, or anything that points to a visitor.
public class ChatAnswer
{
    public Guid Id { get; set; }
    public DateTime CreatedAt { get; set; }
    public List<ChatSearch> Searches { get; set; } = [];
    public List<ChatSuggestion> Suggestions { get; set; } = [];
}

public class ChatSearch
{
    public int Id { get; set; }
    public Guid AnswerId { get; set; }
    public string[] Brands { get; set; } = [];
    public string[] Categories { get; set; } = [];
    public string? Cpu { get; set; }
    public string[] Gpus { get; set; } = [];
    public int[] RamGb { get; set; } = [];
    public int[] StorageGb { get; set; } = [];
    public decimal? MinPrice { get; set; }
    public decimal? MaxPrice { get; set; }
    public bool OnSale { get; set; }
    public bool HasText { get; set; }
    public int ResultCount { get; set; }
}

// The key is (AnswerId, ProductId).
public class ChatSuggestion
{
    public Guid AnswerId { get; set; }
    public int ProductId { get; set; }
    public int Position { get; set; }
    public DateTime? ClickedAt { get; set; }
}
