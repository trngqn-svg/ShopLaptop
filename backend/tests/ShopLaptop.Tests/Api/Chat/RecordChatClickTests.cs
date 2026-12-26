using System.Net;
using System.Text.Json.Nodes;
using ShopLaptop.Core.Chat;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Chat;

// Acceptance criteria CHAT-CLICK-* from docs/api/chat.md.
public class RecordChatClickTests(ApiFactory factory) : ChatTestBase(factory)
{
    // An answer that suggested these products.
    private async Task<string> AnswerAsync(params int[] productIds)
    {
        _model.Searches(new ProductSearch()).Answers("Here.", productIds);
        return (string)(await OkAsync(await SendAsync(ChatHost())))["answerId"]!;
    }

    private Task<HttpResponseMessage> ClickAsync(string answerId, int productId)
        => SendAsync(HttpMethod.Put, $"{ChatPath}/answers/{answerId}/products/{productId}/click", token: null);

    private async Task<JsonNode?> ClickedAtAsync(int productId)
        => (await SuggestionsAsync()).Single(s => (int)s!["ProductId"]! == productId)!["ClickedAt"];

    [Fact]
    public async Task CHAT_CLICK_01_records_the_click_on_that_product_only()
    {
        int p1 = (await CreateAsync()).Id, p2 = (await CreateAsync()).Id;
        var answerId = await AnswerAsync(p1, p2);

        var response = await ClickAsync(answerId, p2);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        AssertIsNow(await ClickedAtAsync(p2));
        Assert.Null(await ClickedAtAsync(p1));
    }

    [Fact]
    public async Task CHAT_CLICK_02_repeating_keeps_the_first_time()
    {
        var p2 = (await CreateAsync()).Id;
        var answerId = await AnswerAsync(p2);
        await ClickAsync(answerId, p2);
        var first = (string)(await ClickedAtAsync(p2))!;

        var response = await ClickAsync(answerId, p2);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(first, (string)(await ClickedAtAsync(p2))!);
    }

    [Fact]
    public async Task CHAT_CLICK_03_unknown_suggestions_return_404()
    {
        int p1 = (await CreateAsync()).Id, p2 = (await CreateAsync()).Id;
        var answerId = await AnswerAsync(p1);

        foreach (var response in new[] { await ClickAsync(answerId, p2), await ClickAsync(Guid.NewGuid().ToString(), p1), await ClickAsync("abc", p1) })
        {
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
            Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        }
        Assert.Null(await ClickedAtAsync(p1));
    }

    [Fact]
    public async Task CHAT_CLICK_04_counts_a_product_hidden_meanwhile()
    {
        var p1 = (await CreateAsync()).Id;
        var answerId = await AnswerAsync(p1);
        await DeleteAsync(p1);

        Assert.Equal(HttpStatusCode.NoContent, (await ClickAsync(answerId, p1)).StatusCode);
        AssertIsNow(await ClickedAtAsync(p1));
    }
}
