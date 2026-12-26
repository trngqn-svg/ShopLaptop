using System.Net;
using System.Text.Json.Nodes;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Api.Reviews;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.AiInsights;

// Acceptance criteria AI-GET-* from docs/api/ai-insights.md.
// Chat records are written straight to the DB: a real answer needs the model and always happens now.
public class GetAiInsightsTests(ApiFactory factory) : ReviewTestBase(factory)
{
    private const string InsightsPath = "/api/ai-insights";
    private const decimal Million = 1_000_000m;

    // What one recorded search holds; Results is ResultCount.
    private sealed record Search(int Results = 1)
    {
        public string[] Brands { get; init; } = [];
        public string[] Categories { get; init; } = [];
        public string? Cpu { get; init; }
        public string[] Gpus { get; init; } = [];
        public int[] RamGb { get; init; } = [];
        public int[] StorageGb { get; init; } = [];
        public decimal? MinPrice { get; init; }
        public decimal? MaxPrice { get; init; }
        public bool OnSale { get; init; }
        public bool HasText { get; init; }
    }

    private sealed record Totals(int Answers, int AnswersWithSearch, int AnswersWithoutMatch, int Suggestions, int Clicks);
    private sealed record Day(DateOnly Date, int Answers);
    private sealed record DemandValue(string Value, int AnswerCount, int NoMatchCount, bool InShop);
    private sealed record Demand(
        List<DemandValue> Brands, List<DemandValue> Categories, List<DemandValue> Cpus, List<DemandValue> Gpus,
        List<DemandValue> RamGb, List<DemandValue> StorageGb);
    private sealed record Budget(decimal? UpTo, int AnswerCount);
    private sealed record Miss(
        DateOnly Date, string[] Brands, string[] Categories, string? Cpu, string[] Gpus, int[] RamGb, int[] StorageGb,
        decimal? MinPrice, decimal? MaxPrice, bool OnSale, bool HasText);
    private sealed record Suggested(int ProductId, string Name, string? ThumbnailUrl, int SuggestionCount, int ClickCount);
    private sealed record Insights(
        DateOnly From, DateOnly To, Totals Totals, List<Day> Daily, Demand Demand, List<Budget> Budgets, int NoBudgetCount,
        List<Miss> LatestMisses, List<Suggested> TopProducts);

    private static DateOnly VietnamDay(DateTime utc) => DateOnly.FromDateTime(utc.AddHours(7));
    private static DateOnly VietnamToday => VietnamDay(DateTime.UtcNow);

    // 00:00 in Vietnam, as UTC.
    private static DateTime StartOf(DateOnly day) => DateTime.SpecifyKind(day.ToDateTime(TimeOnly.MinValue).AddHours(-7), DateTimeKind.Utc);

    private async Task<Insights> InsightsAsync(string query = "") => await ReadAsync<Insights>(await GetAsync(InsightsPath + query, "admin"));

    private Task<Guid> AnswerAsync(params Search[] searches) => AnswerAtAsync(DateTime.UtcNow, searches);

    private async Task<Guid> AnswerAtAsync(DateTime createdAt, params Search[] searches)
    {
        var id = Guid.NewGuid();
        await ExecuteAsync("""INSERT INTO "ChatAnswers" ("Id", "CreatedAt") VALUES ($1, $2)""", id, createdAt);
        foreach (var s in searches)
            await ExecuteAsync(
                """
                INSERT INTO "ChatSearches" ("AnswerId", "Brands", "Categories", "Cpu", "Gpus", "RamGb", "StorageGb", "MinPrice", "MaxPrice", "OnSale", "HasText", "ResultCount")
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
                """,
                id, s.Brands, s.Categories, (object?)s.Cpu ?? DBNull.Value, s.Gpus, s.RamGb, s.StorageGb,
                (object?)s.MinPrice ?? DBNull.Value, (object?)s.MaxPrice ?? DBNull.Value, s.OnSale, s.HasText, s.Results);
        return id;
    }

    private Task<int> SuggestAsync(Guid answerId, int productId, bool clicked = false, int position = 1)
        => ExecuteAsync(
            """INSERT INTO "ChatSuggestions" ("AnswerId", "ProductId", "Position", "ClickedAt") VALUES ($1, $2, $3, $4)""",
            answerId, productId, position, clicked ? DateTime.UtcNow : DBNull.Value);

    [Fact]
    public async Task AI_GET_01_nothing_recorded()
    {
        var response = await GetAsync(InsightsPath, "admin");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = JsonNode.Parse(await response.Content.ReadAsStringAsync())!;
        AssertOnlyFields(json, ["from", "to", "totals", "daily", "demand", "budgets", "noBudgetCount", "latestMisses", "topProducts"]);
        AssertOnlyFields(json["totals"], ["answers", "answersWithSearch", "answersWithoutMatch", "suggestions", "clicks"]);
        AssertOnlyFields(json["daily"]![0], ["date", "answers"]);
        AssertOnlyFields(json["demand"], ["brands", "categories", "cpus", "gpus", "ramGb", "storageGb"]);
        AssertOnlyFields(json["budgets"]![0], ["upTo", "answerCount"]);

        var insights = await InsightsAsync();
        Assert.Equal(new Totals(0, 0, 0, 0, 0), insights.Totals);
        Assert.Equal(30, insights.Daily.Count);
        Assert.All(insights.Daily, d => Assert.Equal(0, d.Answers));
        Assert.All(json["demand"]!.AsObject(), list => Assert.Empty(list.Value!.AsArray()));
        Assert.Equal([new(15 * Million, 0), new(20 * Million, 0), new(30 * Million, 0), new(50 * Million, 0), new(null, 0)], insights.Budgets);
        Assert.Equal(0, insights.NoBudgetCount);
        Assert.Empty(insights.LatestMisses);
        Assert.Empty(insights.TopProducts);
    }

    [Fact]
    public async Task AI_GET_02_totals()
    {
        int p1 = (await CreateAsync()).Id, p2 = (await CreateAsync()).Id;
        await AnswerAsync();
        var b = await AnswerAsync(new Search(0), new Search(3));
        await SuggestAsync(b, p1, clicked: true);
        await SuggestAsync(b, p2, position: 2);
        await AnswerAsync(new Search(0), new Search(0));

        var insights = await InsightsAsync();

        Assert.Equal(new Totals(3, 2, 1, 2, 1), insights.Totals);
        Assert.Equal(new Day(VietnamToday, 3), insights.Daily[^1]);
    }

    [Theory]
    [InlineData(7)]
    [InlineData(30)]
    [InlineData(90)]
    public async Task AI_GET_03_one_entry_per_day_up_to_today(int days)
    {
        var insights = await InsightsAsync($"?days={days}");

        var today = VietnamToday;
        Assert.Equal(Enumerable.Range(0, days).Select(i => today.AddDays(i - days + 1)), insights.Daily.Select(d => d.Date));
        Assert.Equal((insights.Daily[0].Date, today), (insights.From, insights.To));
    }

    [Fact]
    public async Task AI_GET_04_only_answers_of_the_period_count()
    {
        int p1 = (await CreateAsync()).Id, p2 = (await CreateAsync()).Id;
        var firstDay = VietnamToday.AddDays(-6);
        await SuggestAsync(await AnswerAtAsync(StartOf(firstDay), new Search(0) { Brands = ["Inside"], MaxPrice = Million }), p1, clicked: true);
        await SuggestAsync(await AnswerAtAsync(StartOf(firstDay).AddSeconds(-1), new Search(0) { Brands = ["Before"], MaxPrice = Million }), p2, clicked: true);

        var week = await InsightsAsync("?days=7");
        var month = await InsightsAsync("?days=30");

        Assert.Equal(new Totals(1, 1, 1, 1, 1), week.Totals);
        Assert.Equal(new Day(firstDay, 1), week.Daily[0]);
        Assert.Equal(["Inside"], week.Demand.Brands.Select(v => v.Value));
        Assert.Equal(1, week.Budgets[0].AnswerCount);
        Assert.Equal(["Inside"], week.LatestMisses.Select(m => m.Brands.Single()));
        Assert.Equal([p1], week.TopProducts.Select(p => p.ProductId));

        Assert.Equal(new Totals(2, 2, 2, 2, 2), month.Totals);
        Assert.Equal(1, month.Daily.Single(d => d.Date == firstDay.AddDays(-1)).Answers);
        Assert.Equal(["Before", "Inside"], month.Demand.Brands.Select(v => v.Value));
        Assert.Equal(2, month.Budgets[0].AnswerCount);
        Assert.Equal(2, month.LatestMisses.Count);
        Assert.Equal([p1, p2], month.TopProducts.Select(p => p.ProductId));
    }

    [Fact]
    public async Task AI_GET_05_counts_answers_and_ignores_case()
    {
        await AnswerAsync(new Search { Brands = ["ASUS"] }, new Search { Brands = ["ASUS"] });
        await AnswerAsync(new Search { Brands = ["Asus"] });
        await AnswerAsync(new Search { Brands = ["Asus"] });

        var brand = Assert.Single((await InsightsAsync()).Demand.Brands);

        Assert.Equal(("ASUS", 3), (brand.Value, brand.AnswerCount));
    }

    [Fact]
    public async Task AI_GET_06_no_match_means_every_search_with_the_value_failed()
    {
        await AnswerAsync(new Search(0) { Brands = ["Razer"] });
        await AnswerAsync(new Search(0) { Brands = ["Razer"] }, new Search(2) { Brands = ["Razer"] });
        await AnswerAsync(new Search(0) { Brands = ["Razer"] }, new Search(5));

        var brand = Assert.Single((await InsightsAsync()).Demand.Brands);

        Assert.Equal((3, 2), (brand.AnswerCount, brand.NoMatchCount));
    }

    [Fact]
    public async Task AI_GET_07_tells_what_the_shop_sells_now()
    {
        await CreateAsync(
            ("brandId", await CreateBrandAsync("Asus")), ("categoryId", await CreateCategoryAsync("Gaming")),
            ("cpu", "AMD Ryzen 7 7840HS"), ("gpu", "NVIDIA RTX 4060"), ("ramGb", 16), ("storageGb", 512));
        await CreateAsync(
            ("brandId", await CreateBrandAsync("Dell")), ("categoryId", await CreateCategoryAsync("Office")),
            ("cpu", "Intel Core i5"), ("gpu", "NVIDIA RTX 4090"), ("ramGb", 32), ("storageGb", 1024), ("isActive", false));
        await AnswerAsync(
            new Search { Brands = ["asus", "Dell", "Razer"], Categories = ["gaming", "Office"], Cpu = "ryzen 7", Gpus = ["rtx 4060", "RTX 4090"], RamGb = [16, 32], StorageGb = [512, 1024] },
            new Search { Cpu = "Intel" });

        var d = (await InsightsAsync()).Demand;

        var inShop = new[] { d.Brands, d.Categories, d.Cpus, d.Gpus, d.RamGb, d.StorageGb }.SelectMany(list => list).ToDictionary(v => v.Value, v => v.InShop);
        Assert.Equal(13, inShop.Count);
        Assert.Equal(
            new[] { "asus", "gaming", "ryzen 7", "rtx 4060", "16", "512" }.Order(StringComparer.Ordinal),
            inShop.Where(v => v.Value).Select(v => v.Key).Order(StringComparer.Ordinal));
    }

    [Fact]
    public async Task AI_GET_08_ten_most_wanted_values()
    {
        var brands = Enumerable.Range(0, 11).Select(i => $"{(char)('A' + i)} brand").ToArray();
        await AnswerAsync(new Search { Brands = [.. brands.Reverse()] });
        await AnswerAsync(new Search { Brands = [brands[10]] });

        var shown = (await InsightsAsync()).Demand.Brands;

        Assert.Equal([brands[10], .. brands.Take(9)], shown.Select(v => v.Value));
        Assert.Equal((2, 1), (shown[0].AnswerCount, shown[1].AnswerCount));
    }

    [Fact]
    public async Task AI_GET_09_numbers_sort_as_numbers()
    {
        foreach (var ram in new[] { 32, 8, 16 }) await AnswerAsync(new Search { RamGb = [ram] });

        Assert.Equal(["8", "16", "32"], (await InsightsAsync()).Demand.RamGb.Select(v => v.Value));
    }

    [Fact]
    public async Task AI_GET_10_budgets_use_the_first_maximum_price()
    {
        await AnswerAsync(new Search { MaxPrice = 15_000_000 });
        await AnswerAsync(new Search { MaxPrice = 15_000_001 });
        await AnswerAsync(new Search { MaxPrice = 20_000_000 }, new Search { MaxPrice = 60_000_000 });
        await AnswerAsync(new Search(), new Search { MaxPrice = 50_000_000 });
        await AnswerAsync(new Search { MaxPrice = 50_000_001 });
        await AnswerAsync(new Search());
        await AnswerAsync();

        var insights = await InsightsAsync();

        Assert.Equal(new List<int> { 1, 2, 0, 1, 1 }, insights.Budgets.Select(b => b.AnswerCount));
        Assert.Equal(1, insights.NoBudgetCount);
    }

    [Fact]
    public async Task AI_GET_11_latest_searches_without_a_match()
    {
        var newest = DateTime.UtcNow;
        for (var i = 0; i < 11; i++)
            await AnswerAtAsync(newest.AddDays(-i), new Search(0)
            {
                Brands = [$"Brand {i}"], Categories = ["Gaming"], Cpu = "Ryzen", Gpus = ["RTX 4060", "RTX 4070"], RamGb = [16, 32], StorageGb = [512],
                MinPrice = 10 * Million, MaxPrice = 20 * Million, OnSale = true, HasText = true,
            });
        await AnswerAsync(new Search { Brands = ["Found"] });

        var misses = (await InsightsAsync()).LatestMisses;

        Assert.Equal(Enumerable.Range(0, 10).Select(i => $"Brand {i}"), misses.Select(m => m.Brands.Single()));
        Assert.Equal(Enumerable.Range(0, 10).Select(i => VietnamDay(newest.AddDays(-i))), misses.Select(m => m.Date));
        var miss = misses[0];
        Assert.Equal(("Gaming", "Ryzen", 10 * Million, 20 * Million, true, true),
            (miss.Categories.Single(), miss.Cpu, miss.MinPrice, miss.MaxPrice, miss.OnSale, miss.HasText));
        Assert.Equal(["RTX 4060", "RTX 4070"], miss.Gpus);
        Assert.Equal(new List<int> { 16, 32, 512 }, miss.RamGb.Concat(miss.StorageGb));
    }

    [Fact]
    public async Task AI_GET_12_most_suggested_products()
    {
        int p1 = (await CreateAsync()).Id, p2 = (await CreateAsync()).Id, p3 = (await CreateAsync()).Id;
        Guid a = await AnswerAsync(), b = await AnswerAsync();
        await SuggestAsync(a, p2, position: 1);
        await SuggestAsync(b, p2, position: 1);
        await SuggestAsync(a, p1, clicked: true, position: 2);
        await SuggestAsync(b, p1, position: 2);
        await SuggestAsync(a, p3, clicked: true, position: 3);
        await ExecuteAsync("""UPDATE "Products" SET "Name" = 'New name' WHERE "Id" = $1""", p1);
        await DeleteAsync(p2);

        var top = (await InsightsAsync()).TopProducts;

        Assert.Equal([(p1, 2, 1), (p2, 2, 0), (p3, 1, 1)], top.Select(p => (p.ProductId, p.SuggestionCount, p.ClickCount)));
        Assert.Equal("New name", top[0].Name);
    }

    [Fact]
    public async Task AI_GET_13_at_most_ten_products()
    {
        var ids = new List<int>();
        for (var i = 0; i < 11; i++) ids.Add((await CreateAsync()).Id);
        foreach (var id in Enumerable.Reverse(ids)) await SuggestAsync(await AnswerAsync(), id);

        var insights = await InsightsAsync();

        Assert.Equal(ids.Take(10), insights.TopProducts.Select(p => p.ProductId));
        Assert.Equal(11, insights.Totals.Suggestions);
    }

    [Fact]
    public async Task AI_GET_14_never_shows_an_answer_id()
    {
        var answerId = await AnswerAsync(new Search(0) { Brands = ["Razer"] });
        await SuggestAsync(answerId, (await CreateAsync()).Id);

        var response = await GetAsync(InsightsPath, "admin");
        var body = await response.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.DoesNotContain("answerId", body, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain(answerId.ToString(), body, StringComparison.OrdinalIgnoreCase);
    }

    [Theory]
    [InlineData("0")]
    [InlineData("31")]
    [InlineData("abc")]
    public async Task AI_GET_15_unknown_period_returns_400(string days)
        => await RegisterTests.AssertValidationErrorAsync(await GetAsync($"{InsightsPath}?days={days}", "admin"), "days");

    [Fact]
    public async Task AI_GET_16_admins_only()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await GetAsync(InsightsPath)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await GetAsync(InsightsPath, "customer")).StatusCode);
    }

    private Task<Guid> GpuAnswerAsync(params string[] gpus) => AnswerAsync([.. gpus.Select(g => new Search { Gpus = [g] })]);

    [Fact]
    public async Task AI_GET_17_spellings_of_one_gpu_are_one_value()
    {
        foreach (var gpu in new[] { "4070", "4070", "RTX 4070", "rtx4070", "NVIDIA GeForce RTX 4070 Laptop GPU", "RTX 4070 Ti" })
            await GpuAnswerAsync(gpu);
        await GpuAnswerAsync("4070", "RTX 4070");

        var gpus = (await InsightsAsync()).Demand.Gpus;

        Assert.Equal([("RTX 4070", 6), ("RTX 4070 Ti", 1)], gpus.Select(g => (g.Value, g.AnswerCount)));
    }

    [Fact]
    public async Task AI_GET_18_no_match_counts_every_spelling_of_the_gpu()
    {
        await AnswerAsync(new Search(0) { Gpus = ["4070"] }, new Search(2) { Gpus = ["RTX 4070"] });
        await AnswerAsync(new Search(0) { Gpus = ["4070"] }, new Search(0) { Gpus = ["RTX 4070"] });

        var gpu = Assert.Single((await InsightsAsync()).Demand.Gpus);

        Assert.Equal(("RTX 4070", 2, 1), (gpu.Value, gpu.AnswerCount, gpu.NoMatchCount));
    }

    [Fact]
    public async Task AI_GET_19_a_gpu_is_in_the_shop_under_any_spelling()
    {
        await CreateAsync(("gpu", "NVIDIA RTX 4060"));
        foreach (var gpu in new[] { "GeForce RTX 4060", "RTX 4060 Ti", "RTX", "Arc" }) await GpuAnswerAsync(gpu);

        var gpus = (await InsightsAsync()).Demand.Gpus;

        Assert.Equal(
            [("Arc", false), ("GeForce RTX 4060", true), ("RTX", true), ("RTX 4060 Ti", false)],
            gpus.Select(g => (g.Value, g.InShop)));
    }
}
