using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using ShopLaptop.Core.Catalog;
using ShopLaptop.Core.Chat;

namespace ShopLaptop.Infrastructure.Chat;

// Gemini's generateContent REST API: https://aistudio.google.com/api-reference/generate-content
// The model is made to call a function every time: searchProducts to look something up, or answer to finish.
// One instance serves one visitor message, so the retry and the switch to the second model are kept in fields.
public sealed class GeminiChatModel(HttpClient http, IOptions<GeminiOptions> options, ILogger<GeminiChatModel>? logger = null) : IChatModel
{
    private const string SearchFunction = "searchProducts";
    private const string AnswerFunction = "answer";
    private static readonly JsonSerializerOptions Json = JsonSerializerOptions.Web;

    private sealed record Answer(string? Reply, int[]? ProductIds);

    private bool _retried;
    private bool _useSecond;

    public async Task<ModelTurn> NextAsync(ChatPrompt prompt, CancellationToken ct)
    {
        var o = options.Value;
        if (string.IsNullOrWhiteSpace(o.ApiKey)) throw new ChatModelException("Gemini__ApiKey is not set.");
        while (true)
        {
            try
            {
                return _useSecond ? await CallAsync(o.FallbackModel, prompt, ct) : await CallMainAsync(prompt, ct);
            }
            catch (ChatModelException ex) when (ex.IsTemporary && !_retried)
            {
                logger?.LogWarning(ex, "Gemini failed for a moment, asking the same model again.");
                _retried = true;
                await Task.Delay(TimeSpan.FromSeconds(o.RetryDelaySeconds), ct);
            }
            catch (ChatModelException ex) when (!_useSecond && !string.IsNullOrWhiteSpace(o.FallbackModel))
            {
                logger?.LogWarning(ex, "{Main} failed, going on with {Second}.", o.Model, o.FallbackModel);
                _useSecond = true;
            }
        }
    }

    // Gives up early, so there is time left for the second model.
    private async Task<ModelTurn> CallMainAsync(ChatPrompt prompt, CancellationToken ct)
    {
        var seconds = options.Value.MainTimeoutSeconds;
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(seconds));
        try
        {
            return await CallAsync(options.Value.Model, prompt, timeout.Token);
        }
        catch (OperationCanceledException ex) when (!ct.IsCancellationRequested)
        {
            throw new ChatModelException($"Gemini did not answer within {seconds} seconds.", ex);
        }
    }

    private async Task<ModelTurn> CallAsync(string model, ChatPrompt prompt, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Post, $"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent");
        request.Headers.TryAddWithoutValidation("x-goog-api-key", options.Value.ApiKey);
        request.Content = JsonContent.Create(Body(prompt), options: Json);
        try
        {
            using var response = await http.SendAsync(request, ct);
            var body = await response.Content.ReadAsStringAsync(ct);
            // A wrong key, a wrong model name and a used-up quota (429) all end here; the log tells them apart.
            if (!response.IsSuccessStatusCode)
                throw new ChatModelException($"Gemini answered {(int)response.StatusCode}: {body[..Math.Min(body.Length, 500)]}")
                {
                    IsTemporary = response.StatusCode is HttpStatusCode.InternalServerError or HttpStatusCode.BadGateway
                        or HttpStatusCode.ServiceUnavailable or HttpStatusCode.GatewayTimeout,
                };
            return Parse(JsonNode.Parse(body));
        }
        catch (Exception ex) when (ex is HttpRequestException or JsonException or InvalidOperationException)
        {
            throw new ChatModelException("The Gemini request failed.", ex) { IsTemporary = ex is HttpRequestException };
        }
    }

    private static JsonObject Body(ChatPrompt prompt)
    {
        var contents = new JsonArray();
        foreach (var m in prompt.Messages)
            contents.Add(new JsonObject { ["role"] = m.Role == "assistant" ? "model" : "user", ["parts"] = new JsonArray(new JsonObject { ["text"] = m.Content }) });
        foreach (var (turn, results) in prompt.Exchanges)
        {
            // Sent back exactly as received: Gemini signs its own turns.
            var content = (JsonNode)turn.Raw!;
            contents.Add(content.DeepClone());
            contents.Add(new JsonObject { ["role"] = "user", ["parts"] = Responses(content, results) });
        }

        return new JsonObject
        {
            ["systemInstruction"] = new JsonObject { ["parts"] = new JsonArray(new JsonObject { ["text"] = prompt.Instructions }) },
            ["contents"] = contents,
            ["tools"] = new JsonArray(new JsonObject { ["functionDeclarations"] = Functions() }),
            ["toolConfig"] = new JsonObject
            {
                ["functionCallingConfig"] = new JsonObject
                {
                    ["mode"] = "ANY",
                    ["allowedFunctionNames"] = prompt.MustAnswer ? new JsonArray(AnswerFunction) : new JsonArray(SearchFunction, AnswerFunction),
                },
            },
        };
    }

    // Every function call needs a response, also an answer given too early in the same turn as a search.
    private static JsonArray Responses(JsonNode content, IReadOnlyList<SearchResult> results)
    {
        var parts = new JsonArray();
        var next = 0;
        foreach (var call in Calls(content))
        {
            var name = (string?)call["name"];
            var response = new JsonObject
            {
                ["name"] = name,
                ["response"] = name == SearchFunction
                    ? JsonSerializer.SerializeToNode(results[next++], Json)
                    : new JsonObject { ["error"] = "Read the search results first, then answer." },
            };
            if (call["id"] is { } id) response["id"] = id.DeepClone();
            parts.Add(new JsonObject { ["functionResponse"] = response });
        }
        return parts;
    }

    private static ModelTurn Parse(JsonNode? body)
    {
        // No candidate, or one without parts: Gemini blocked the prompt or the answer.
        var content = body?["candidates"]?.AsArray().FirstOrDefault()?["content"];
        if (content?["parts"] is null) return new ModelTurn([], null, []);

        var calls = Calls(content);
        var searches = calls.Where(c => (string?)c["name"] == SearchFunction)
            .Select(c => c["args"].Deserialize<ProductSearch>(Json) ?? new ProductSearch()).ToList();
        if (searches.Count > 0) return new ModelTurn(searches, null, []) { Raw = content };

        var answer = calls.FirstOrDefault(c => (string?)c["name"] == AnswerFunction)?["args"].Deserialize<Answer>(Json);
        return new ModelTurn([], answer?.Reply, answer?.ProductIds ?? []);
    }

    private static List<JsonNode> Calls(JsonNode content)
        => [.. content["parts"]!.AsArray().Select(p => p?["functionCall"]).OfType<JsonNode>()];

    private static JsonArray Functions() =>
    [
        new JsonObject
        {
            ["name"] = SearchFunction,
            ["description"] = "Finds laptops sold by the shop, at most 10. All filters are optional and combine with AND; several values of one filter combine with OR.",
            ["parameters"] = Schema(new JsonObject
            {
                ["q"] = Type("STRING", "Part of the product name. Leave out unless the visitor names a model."),
                ["brand"] = List("STRING", "Exact brand names from the list you were given"),
                ["category"] = List("STRING", "Exact category names from the list you were given"),
                ["minPrice"] = Type("NUMBER", "Lowest price in VND"),
                ["maxPrice"] = Type("NUMBER", "Highest price in VND"),
                ["onSale"] = Type("BOOLEAN", "true = only products on sale now"),
                ["cpu"] = Type("STRING", "Part of the CPU name, such as i7 or Ryzen 7"),
                ["gpu"] = List("STRING", "Parts of GPU names, such as RTX 4060"),
                ["ramGb"] = List("INTEGER", "Exact RAM sizes in GB. For 'at least 16' send 16, 32 and 64"),
                ["storageGb"] = List("INTEGER", "Exact storage sizes in GB, such as 512 or 1024"),
                ["sort"] = new JsonObject { ["type"] = "STRING", ["enum"] = new JsonArray([.. ProductRules.Sorts.Select(s => JsonValue.Create(s))]) },
            }),
        },
        new JsonObject
        {
            ["name"] = AnswerFunction,
            ["description"] = "Sends the final reply to the visitor.",
            ["parameters"] = Schema(new JsonObject
            {
                ["reply"] = Type("STRING", "The text the visitor reads"),
                ["productIds"] = List("INTEGER", "Ids of the products you recommend, best first, at most 5. Only ids from searchProducts. Empty when you recommend none"),
            }, "reply", "productIds"),
        },
    ];

    private static JsonObject Schema(JsonObject properties, params string[] required)
    {
        var schema = new JsonObject { ["type"] = "OBJECT", ["properties"] = properties };
        if (required.Length > 0) schema["required"] = new JsonArray([.. required.Select(r => JsonValue.Create(r))]);
        return schema;
    }

    private static JsonObject Type(string type, string description) => new() { ["type"] = type, ["description"] = description };

    private static JsonObject List(string type, string description)
        => new() { ["type"] = "ARRAY", ["description"] = description, ["items"] = new JsonObject { ["type"] = type } };
}
