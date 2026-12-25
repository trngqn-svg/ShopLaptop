using System.Text.Json;
using ShopLaptop.Core.Chat;

namespace ShopLaptop.Tests.Api.Chat;

// Plays the scripted turns in order and repeats the last one. Records every prompt it was given.
public sealed class FakeChatModel : IChatModel
{
    private readonly List<Func<CancellationToken, Task<ModelTurn>>> _script = [];

    public List<ChatPrompt> Prompts { get; } = [];

    // Everything the model received so far, as text.
    public string Received => JsonSerializer.Serialize(Prompts);

    public FakeChatModel Searches(params ProductSearch[] searches) => Add(_ => Task.FromResult(new ModelTurn(searches, null, [])));
    public FakeChatModel Answers(string? text, params int[] productIds) => Add(_ => Task.FromResult(new ModelTurn([], text, productIds)));
    public FakeChatModel Fails(string details) => Add(_ => throw new ChatModelException(details));

    public FakeChatModel Hangs() => Add(async ct =>
    {
        await Task.Delay(Timeout.Infinite, ct);
        throw new InvalidOperationException("unreachable");
    });

    public Task<ModelTurn> NextAsync(ChatPrompt prompt, CancellationToken ct)
    {
        // Copied, because the caller may keep adding to its own list of exchanges.
        Prompts.Add(prompt with { Exchanges = [.. prompt.Exchanges] });
        return _script[Math.Min(Prompts.Count, _script.Count) - 1](ct);
    }

    private FakeChatModel Add(Func<CancellationToken, Task<ModelTurn>> turn)
    {
        _script.Add(turn);
        return this;
    }
}
