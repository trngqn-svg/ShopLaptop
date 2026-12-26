using System.Net;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace ShopLaptop.Tests.Api.Chat;

// Stands in for Google: canned answers per model name, in order. Records every call.
public sealed class GeminiStub : HttpMessageHandler
{
    private readonly Dictionary<string, Queue<Func<CancellationToken, Task<HttpResponseMessage>>>> _script = [];

    public List<(string Model, JsonNode Body)> Calls { get; } = [];
    public IEnumerable<string> Models => Calls.Select(c => c.Model);

    public GeminiStub Fails(string model, HttpStatusCode status)
        => Add(model, _ => Task.FromResult(new HttpResponseMessage(status) { Content = new StringContent("provider-detail") }));

    public GeminiStub Hangs(string model) => Add(model, async ct =>
    {
        await Task.Delay(Timeout.Infinite, ct);
        throw new InvalidOperationException("unreachable");
    });

    public GeminiStub Answers(string model, string reply, params int[] productIds)
        => Call(model, "answer", new { reply, productIds });

    public GeminiStub Searches(string model, object filters) => Call(model, "searchProducts", filters);

    private GeminiStub Call(string model, string name, object args)
    {
        var json = JsonSerializer.Serialize(new
        {
            candidates = new[] { new { content = new { role = "model", parts = new[] { new { functionCall = new { name, args } } } } } },
        });
        return Add(model, _ => Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent(json) }));
    }

    private GeminiStub Add(string model, Func<CancellationToken, Task<HttpResponseMessage>> answer)
    {
        if (!_script.TryGetValue(model, out var queue)) _script[model] = queue = new();
        queue.Enqueue(answer);
        return this;
    }

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
    {
        var model = request.RequestUri!.Segments[^1].Split(':')[0];
        Calls.Add((model, JsonNode.Parse(await request.Content!.ReadAsStringAsync(ct))!));
        return await _script[model].Dequeue()(ct); // an unexpected call throws, so the test fails
    }
}
