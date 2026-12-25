using System.Net;
using System.Text.Json.Nodes;
using Microsoft.Extensions.Options;
using ShopLaptop.Core.Chat;
using ShopLaptop.Infrastructure.Chat;

namespace ShopLaptop.Tests.Api.Chat;

// The Gemini adapter against canned responses: what it sends and how it reads the answer. No network.
public class GeminiChatModelTests
{
    private const string SearchTurn = """
        {"candidates":[{"content":{"role":"model","parts":[
          {"functionCall":{"id":"c1","name":"searchProducts","args":{"brand":["Asus"],"maxPrice":30000000,"ramGb":[16,32],"sort":"price_asc"}},"thoughtSignature":"sig"},
          {"functionCall":{"id":"c2","name":"answer","args":{"reply":"Too early","productIds":[]}}}]}}]}
        """;
    private const string AnswerTurn = """
        {"candidates":[{"content":{"role":"model","parts":[{"functionCall":{"name":"answer","args":{"reply":"Take this one.","productIds":[7,3]}}}]}}]}
        """;

    private sealed class StubHandler(HttpStatusCode status, string body) : HttpMessageHandler
    {
        public HttpRequestMessage? Request { get; private set; }
        public JsonNode? Sent { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            Request = request;
            Sent = JsonNode.Parse(await request.Content!.ReadAsStringAsync(ct));
            return new HttpResponseMessage(status) { Content = new StringContent(body) };
        }
    }

    private static readonly ChatPrompt FirstPrompt = new(
        "Be helpful.", [new("user", "Hi"), new("assistant", "Hello"), new("user", "A laptop?")], [], MustAnswer: false);

    private static async Task<(ModelTurn Turn, StubHandler Handler)> AskAsync(ChatPrompt prompt, string body, HttpStatusCode status = HttpStatusCode.OK)
    {
        var handler = new StubHandler(status, body);
        var model = new GeminiChatModel(new HttpClient(handler), Options.Create(new GeminiOptions { ApiKey = "test-key", Model = "some-model" }));
        return (await model.NextAsync(prompt, default), handler);
    }

    [Fact]
    public async Task Sends_the_conversation_and_reads_a_search()
    {
        var (turn, handler) = await AskAsync(FirstPrompt, SearchTurn);

        Assert.EndsWith("/v1beta/models/some-model:generateContent", handler.Request!.RequestUri!.AbsoluteUri);
        Assert.Equal("test-key", handler.Request.Headers.GetValues("x-goog-api-key").Single());
        Assert.Equal(["user", "model", "user"], handler.Sent!["contents"]!.AsArray().Select(c => (string)c!["role"]!));
        var search = Assert.Single(turn.Searches);
        Assert.Equal(["Asus"], search.Brand!);
        Assert.Equal(30_000_000m, search.MaxPrice);
        Assert.Equal([16, 32], search.RamGb!);
        Assert.Equal("price_asc", search.Sort);
    }

    [Fact]
    public async Task Returns_its_turn_unchanged_with_one_response_per_call_and_reads_the_answer()
    {
        var (searchTurn, _) = await AskAsync(FirstPrompt, SearchTurn);
        var prompt = FirstPrompt with { Exchanges = [new ToolExchange(searchTurn, [new SearchResult([], "Bad filter.")])], MustAnswer = true };

        var (turn, handler) = await AskAsync(prompt, AnswerTurn);

        var contents = handler.Sent!["contents"]!.AsArray();
        Assert.True(JsonNode.DeepEquals(JsonNode.Parse(SearchTurn)!["candidates"]![0]!["content"], contents[3]));
        var responses = contents[4]!["parts"]!.AsArray().Select(p => p!["functionResponse"]!).ToList();
        Assert.Equal(["c1", "c2"], responses.Select(r => (string)r["id"]!));
        Assert.Equal("Bad filter.", (string)responses[0]["response"]!["error"]!);
        Assert.Equal(["answer"], handler.Sent["toolConfig"]!["functionCallingConfig"]!["allowedFunctionNames"]!.AsArray().Select(n => (string)n!));
        Assert.Equal("Take this one.", turn.Text);
        Assert.Equal([7, 3], turn.ProductIds);
    }

    [Theory]
    [InlineData("""{"promptFeedback":{"blockReason":"SAFETY"}}""")]
    [InlineData("""{"candidates":[{"finishReason":"SAFETY"}]}""")]
    public async Task Blocked_answer_has_no_text(string body)
    {
        var (turn, _) = await AskAsync(FirstPrompt, body);

        Assert.Empty(turn.Searches);
        Assert.Null(turn.Text);
    }

    [Theory]
    [InlineData(HttpStatusCode.TooManyRequests, """{"error":{"status":"RESOURCE_EXHAUSTED"}}""")]
    [InlineData(HttpStatusCode.OK, "not json")]
    public async Task Provider_failure_is_a_chat_model_exception(HttpStatusCode status, string body)
        => await Assert.ThrowsAsync<ChatModelException>(() => AskAsync(FirstPrompt, body, status));
}
