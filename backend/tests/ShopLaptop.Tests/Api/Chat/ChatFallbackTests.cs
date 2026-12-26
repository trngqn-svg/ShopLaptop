using System.Net;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using ShopLaptop.Core.Chat;
using ShopLaptop.Infrastructure.Chat;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Chat;

// Acceptance criteria CHAT-FALL-* from docs/api/chat.md.
public class ChatFallbackTests(ApiFactory factory) : ChatTestBase(factory)
{
    private const string Main = "main";
    private const string Second = "second";
    private const string BasicReply = "Our AI assistant is busy, so here are laptops that match the words in your message.";
    private const string BasicNoMatch = "Our AI assistant is busy, and no laptop matches the words in your message. Try a higher budget or fewer details.";

    private readonly GeminiStub _gemini = new();

    // The real Gemini client, talking to the stub instead of Google.
    private HttpClient GeminiHost(string second = Second) => ChatHost(useFake: false, configure: builder =>
    {
        builder.UseSetting("Gemini:ApiKey", "test-key");
        builder.UseSetting("Gemini:Model", Main);
        builder.UseSetting("Gemini:FallbackModel", second);
        builder.UseSetting("Gemini:RetryDelaySeconds", "0");
        builder.UseSetting("Gemini:MainTimeoutSeconds", "1");
        builder.ConfigureTestServices(services =>
            services.AddHttpClient<IChatModel, GeminiChatModel>().ConfigurePrimaryHttpMessageHandler(() => _gemini));
    });

    private HttpClient FailingHost(int guestLimit = 100)
    {
        _model.Fails("quota");
        return ChatHost(guestLimit);
    }

    private static object Say(string text) => Body(Message("user", text));

    private static void AssertByAi(JsonNode reply, string text)
    {
        Assert.Equal(text, (string)reply["reply"]!);
        Assert.False((bool)reply["isBasic"]!);
        Assert.NotNull(reply["answerId"]);
    }

    private static void AssertBasic(JsonNode reply, string text = BasicReply)
    {
        Assert.Equal(text, (string)reply["reply"]!);
        Assert.True((bool)reply["isBasic"]!);
        AssertHasFields(reply, ["answerId"]);
        Assert.Null(reply["answerId"]);
    }

    private async Task<int> LaptopAsync(params (string Key, object? Value)[] fields) => (await CreateAsync(fields)).Id;

    // ---------- retry and second model ----------

    [Fact]
    public async Task CHAT_FALL_01_retries_a_busy_model_once()
    {
        _gemini.Fails(Main, HttpStatusCode.ServiceUnavailable).Answers(Main, "Hello.");

        AssertByAi(await OkAsync(await SendAsync(GeminiHost())), "Hello.");

        Assert.Equal([Main, Main], _gemini.Models);
    }

    [Fact]
    public async Task CHAT_FALL_02_uses_the_second_model_when_the_retry_fails()
    {
        _gemini.Fails(Main, HttpStatusCode.ServiceUnavailable).Fails(Main, HttpStatusCode.ServiceUnavailable).Answers(Second, "Hello.");

        AssertByAi(await OkAsync(await SendAsync(GeminiHost())), "Hello.");

        Assert.Equal([Main, Main, Second], _gemini.Models);
    }

    [Theory]
    [InlineData(HttpStatusCode.TooManyRequests)]
    [InlineData(HttpStatusCode.NotFound)]
    public async Task CHAT_FALL_03_other_failures_go_to_the_second_model_at_once(HttpStatusCode status)
    {
        _gemini.Fails(Main, status).Answers(Second, "Hello.");

        AssertByAi(await OkAsync(await SendAsync(GeminiHost())), "Hello.");

        Assert.Equal([Main, Second], _gemini.Models);
    }

    [Fact]
    public async Task CHAT_FALL_04_the_second_model_continues_the_conversation()
    {
        var p1 = await LaptopAsync(("name", "Asus Zen"));
        _gemini.Searches(Main, new { q = "Zen" }).Fails(Main, HttpStatusCode.TooManyRequests).Answers(Main, "Again.")
            .Answers(Second, "Take the Zen.", p1);
        var chat = GeminiHost();

        var reply = await OkAsync(await SendAsync(chat));

        AssertByAi(reply, "Take the Zen.");
        Assert.Equal([p1], ProductIds(reply));
        var (model, body) = _gemini.Calls[^1];
        Assert.Equal(Second, model);
        Assert.Equal("searchProducts", (string)body["contents"]![1]!["parts"]![0]!["functionCall"]!["name"]!);
        Assert.Contains("Asus Zen", body["contents"]![2]!.ToJsonString());
        Assert.Single(await SearchesAsync());

        AssertByAi(await OkAsync(await SendAsync(chat)), "Again.");
        Assert.Equal([Main, Main, Second, Main], _gemini.Models);
    }

    [Fact]
    public async Task CHAT_FALL_05_only_one_retry_per_message()
    {
        _gemini.Fails(Main, HttpStatusCode.ServiceUnavailable).Searches(Main, new { }).Fails(Main, HttpStatusCode.ServiceUnavailable)
            .Answers(Second, "Hello.");

        AssertByAi(await OkAsync(await SendAsync(GeminiHost())), "Hello.");

        Assert.Equal([Main, Main, Main, Second], _gemini.Models);
    }

    [Theory]
    [InlineData("")]
    [InlineData(Second)]
    public async Task CHAT_FALL_06_basic_answer_when_every_model_is_used_up(string second)
    {
        var asus = await LaptopAsync(("brandId", await CreateBrandAsync("Asus")));
        _gemini.Fails(Main, HttpStatusCode.TooManyRequests).Fails(Second, HttpStatusCode.TooManyRequests);

        var reply = await OkAsync(await SendAsync(GeminiHost(second), Say("laptop Asus")));

        AssertBasic(reply);
        Assert.Equal([asus], ProductIds(reply));
        Assert.Equal(second == "" ? [Main] : [Main, Second], _gemini.Models);
    }

    [Fact]
    public async Task CHAT_FALL_14_a_model_that_is_too_slow_is_not_repeated()
    {
        _gemini.Hangs(Main).Answers(Second, "Hello.");

        AssertByAi(await OkAsync(await SendAsync(GeminiHost())), "Hello.");

        Assert.Equal([Main, Second], _gemini.Models);
    }

    // ---------- basic answer ----------

    [Fact]
    public async Task CHAT_FALL_07_combines_brand_use_and_price()
    {
        int asus = await CreateBrandAsync("Asus"), dell = await CreateBrandAsync("Dell"), gaming = await CreateCategoryAsync("Gaming");
        var match = await LaptopAsync(("brandId", asus), ("categoryId", gaming), ("price", 28000000));
        await LaptopAsync(("brandId", asus), ("categoryId", gaming), ("price", 35000000));
        await LaptopAsync(("brandId", asus), ("price", 20000000));
        await LaptopAsync(("brandId", dell), ("categoryId", gaming), ("price", 20000000));

        var reply = await OkAsync(await SendAsync(FailingHost(), Say("Laptop ASUS chơi game dưới 30 triệu")));

        AssertBasic(reply);
        Assert.Equal([match], ProductIds(reply));
        await AssertNothingRecordedAsync();
    }

    [Fact]
    public async Task CHAT_FALL_08_understands_prices()
    {
        int p15 = await LaptopAsync(("price", 15000000)), p25 = await LaptopAsync(("price", 25000000)), p35 = await LaptopAsync(("price", 35000000));
        var chat = FailingHost();

        foreach (var (text, expected) in new (string, int[])[]
                 {
                     ("dưới 30 triệu", [p25, p15]), ("trên 20tr", [p35, p25]), ("20-30 triệu", [p25]), ("over 30.000.000", [p35]), ("30m", [p25, p15]),
                 })
        {
            var reply = await OkAsync(await SendAsync(chat, Say(text)));
            AssertBasic(reply);
            Assert.True(expected.SequenceEqual(ProductIds(reply)), $"{text}: {string.Join(", ", ProductIds(reply))}");
        }
    }

    [Fact]
    public async Task CHAT_FALL_09_understands_memory_and_graphics_cards()
    {
        var small = await LaptopAsync(("ramGb", 16), ("storageGb", 512), ("gpu", "NVIDIA RTX 4060"));
        var large = await LaptopAsync(("ramGb", 32), ("storageGb", 1024), ("gpu", "NVIDIA RTX 4070"));
        var chat = FailingHost();

        foreach (var (text, expected) in new (string, int[])[]
                 {
                     ("RAM 16GB", [small]), ("ssd 1TB", [large]), ("rtx4070", [large]), ("16GB hoặc 32GB", [large, small]),
                 })
        {
            var reply = await OkAsync(await SendAsync(chat, Say(text)));
            AssertBasic(reply);
            Assert.True(expected.SequenceEqual(ProductIds(reply)), $"{text}: {string.Join(", ", ProductIds(reply))}");
        }
    }

    [Fact]
    public async Task CHAT_FALL_10_at_most_five_active_products()
    {
        var asus = await CreateBrandAsync("Asus");
        for (var i = 0; i < 6; i++) await LaptopAsync(("brandId", asus));
        var hidden = await LaptopAsync(("brandId", asus), ("isActive", false));

        var ids = ProductIds(await OkAsync(await SendAsync(FailingHost(), Say("asus"))));

        Assert.Equal(5, ids.Length);
        Assert.DoesNotContain(hidden, ids);
    }

    [Fact]
    public async Task CHAT_FALL_11_says_when_nothing_matches()
    {
        await LaptopAsync(("brandId", await CreateBrandAsync("Asus")), ("price", 15000000));

        var reply = await OkAsync(await SendAsync(FailingHost(), Say("Asus dưới 5 triệu")));

        AssertBasic(reply, BasicNoMatch);
        Assert.Empty(ProductIds(reply));
    }

    [Fact]
    public async Task CHAT_FALL_12_nothing_to_recognise_returns_503()
    {
        await CreateBrandAsync("Dell");
        await CreateBrandAsync("Asus");
        var chat = FailingHost();

        foreach (var body in new[]
                 {
                     Say("Dellicious"), Say("call 0912 345 678"),
                     Body(Message("user", "Asus"), Message("assistant", "Here."), Message("user", "còn gì nữa không?")),
                 })
            Assert.Equal(HttpStatusCode.ServiceUnavailable, (await SendAsync(chat, body)).StatusCode);
    }

    [Fact]
    public async Task CHAT_FALL_13_basic_answers_count_towards_the_daily_limit()
    {
        await LaptopAsync(("brandId", await CreateBrandAsync("Asus")));
        var chat = FailingHost(guestLimit: 1);

        AssertBasic(await OkAsync(await SendAsync(chat, Say("asus"))));
        Assert.Equal(HttpStatusCode.TooManyRequests, (await SendAsync(chat, Say("asus"))).StatusCode);
    }
}
