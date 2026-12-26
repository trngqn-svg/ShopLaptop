namespace ShopLaptop.Core.Chat;

// The language model behind the assistant (docs/api/chat.md). One call = one request to the provider.
public interface IChatModel
{
    /// <exception cref="ChatModelException">no API key, quota used up, or any provider failure</exception>
    Task<ModelTurn> NextAsync(ChatPrompt prompt, CancellationToken ct);
}

// Everything the model gets to see. With MustAnswer it may not search any more.
public sealed record ChatPrompt(
    string Instructions, IReadOnlyList<ChatMessageDto> Messages, IReadOnlyList<ToolExchange> Exchanges, bool MustAnswer);

// The model either asks for searches, or answers with a text and the ids of the products it recommends.
public sealed record ModelTurn(IReadOnlyList<ProductSearch> Searches, string? Text, IReadOnlyList<int> ProductIds)
{
    // The provider's own form of this turn, handed back to it unchanged in the next call.
    public object? Raw { get; init; }
}

// An earlier turn of this message and one result per search, in the same order.
public sealed record ToolExchange(ModelTurn Turn, IReadOnlyList<SearchResult> Results);

// Arguments of the searchProducts tool: the listProducts filters, with brand and category by name.
public sealed record ProductSearch
{
    public string? Q { get; init; }
    public string[]? Brand { get; init; }
    public string[]? Category { get; init; }
    public decimal? MinPrice { get; init; }
    public decimal? MaxPrice { get; init; }
    public bool OnSale { get; init; }
    public string? Cpu { get; init; }
    public string[]? Gpu { get; init; }
    public int[]? RamGb { get; init; }
    public int[]? StorageGb { get; init; }
    public string? Sort { get; init; }
}

// Error tells the model what was wrong with its filters; Products is then empty.
public sealed record SearchResult(IReadOnlyList<ProductForModel> Products, string? Error = null);

public sealed record ProductForModel(
    int Id, string Name, string Brand, string Category, string Cpu, string? Gpu, int RamGb, int StorageGb, decimal ScreenInches,
    decimal Price, decimal FinalPrice, int? DiscountPercent, bool InStock, decimal? AverageRating, int ReviewCount, string? Description);

// The message is for the server log only; clients never see it.
public sealed class ChatModelException(string message, Exception? inner = null) : Exception(message, inner)
{
    // Worth asking the same model again.
    public bool IsTemporary { get; init; }
}
