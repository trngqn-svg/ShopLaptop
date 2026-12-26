using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using ShopLaptop.Core.Chat;
using ShopLaptop.Tests.Api.Products;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Chat;

// Shared helpers for docs/api/chat.md. The model is always a fake: no network, no key.
public abstract class ChatTestBase(ApiFactory factory) : ProductTestBase(factory), IAsyncLifetime
{
    protected const string ChatPath = "/api/chat";

    protected readonly FakeChatModel _model = new();
    private readonly List<IDisposable> _hosts = [];

    Task IAsyncLifetime.DisposeAsync()
    {
        _hosts.ForEach(h => h.Dispose());
        return Task.CompletedTask;
    }

    // Its own host per test, so the in-memory daily counts start at zero.
    protected HttpClient ChatHost(int guestLimit = 100, int userLimit = 100, int timeoutSeconds = 30, bool useFake = true, Action<IWebHostBuilder>? configure = null)
    {
        var host = Factory.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("Chat:GuestDailyLimit", guestLimit.ToString());
            builder.UseSetting("Chat:UserDailyLimit", userLimit.ToString());
            builder.UseSetting("Chat:TimeoutSeconds", timeoutSeconds.ToString());
            builder.UseSetting("Gemini:ApiKey", ""); // never the developer's real key
            if (useFake) builder.ConfigureTestServices(services => services.AddSingleton<IChatModel>(_model));
            configure?.Invoke(builder);
        });
        _hosts.Add(host);
        return host.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost"), HandleCookies = false });
    }

    protected static object Message(string role, string content) => new { role, content };
    protected static object Body(params object[] messages) => new { messages };

    protected static Task<HttpResponseMessage> SendAsync(HttpClient chat, object? body = null, string? token = null)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, ChatPath)
        {
            Content = JsonContent.Create(body ?? Body(Message("user", "Which laptop should I buy?"))),
        };
        if (token is not null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return chat.SendAsync(request);
    }

    protected static async Task<JsonNode> OkAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return JsonNode.Parse(await response.Content.ReadAsStringAsync())!;
    }

    protected static int[] ProductIds(JsonNode reply) => [.. reply["products"]!.AsArray().Select(p => (int)p!["id"]!)];

    // ---------- what was recorded ----------

    protected Task<JsonArray> AnswersAsync() => RowsAsync("ChatAnswers", "CreatedAt");
    protected Task<JsonArray> SearchesAsync() => RowsAsync("ChatSearches", "Id");
    protected Task<JsonArray> SuggestionsAsync() => RowsAsync("ChatSuggestions", "Position");

    protected async Task AssertNothingRecordedAsync()
    {
        Assert.Empty(await AnswersAsync());
        Assert.Empty(await SearchesAsync());
        Assert.Empty(await SuggestionsAsync());
    }

    protected static void AssertIsNow(JsonNode? time)
        => Assert.InRange(DateTimeOffset.Parse((string)time!), DateTimeOffset.UtcNow.AddMinutes(-1), DateTimeOffset.UtcNow.AddMinutes(1));

    private async Task<JsonArray> RowsAsync(string table, string orderBy)
        => JsonNode.Parse((await ScalarAsync<string>(
            $"""SELECT coalesce(json_agg(t ORDER BY t."{orderBy}"), '[]')::text FROM "{table}" t"""))!)!.AsArray();
}
