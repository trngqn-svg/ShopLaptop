using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using Microsoft.IdentityModel.JsonWebTokens;
using ShopLaptop.Tests.Api.Auth;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Orders;

// Acceptance criteria ORD-CREATE-* from docs/api/orders.md.
public class CreateOrderTests(ApiFactory factory) : OrderTestBase(factory)
{
    [Fact]
    public async Task ORD_CREATE_01_returns_201_with_snapshots_totals_and_location()
    {
        var p1 = await CreateAsync(("name", "ASUS ROG Strix G16"), ("price", 1499.00m), ("stock", 5));
        var p2 = await CreateAsync(("name", "Dell XPS 13"), ("price", 799.00m), ("stock", 3));
        var an = await RegisterCustomerAsync();

        var response = await PostOrderAsync(OrderBody((p1.Id, 2), (p2.Id, 1)), an.Token);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var json = await response.Content.ReadAsStringAsync();
        var order = (await response.Content.ReadFromJsonAsync<Order>())!;
        Assert.Equal("Pending", order.Status);
        Assert.Equal(an.Id, order.UserId);
        Assert.Equal(an.Email, order.CustomerEmail);
        Assert.Equal("Nguyen Van An", order.ShippingName);
        Assert.Equal("0901234567", order.ShippingPhone);
        Assert.Equal("12 Nguyen Hue, District 1, HCMC", order.ShippingAddress);
        Assert.Equal(
            [new OrderItem(p1.Id, "ASUS ROG Strix G16", 1499.00m, 2, 2998.00m), new OrderItem(p2.Id, "Dell XPS 13", 799.00m, 1, 799.00m)],
            order.Items);
        Assert.Equal(3797.00m, order.Total);
        Assert.Equal(DateTimeKind.Utc, order.CreatedAt.Kind);
        Assert.InRange(order.CreatedAt, DateTime.UtcNow.AddMinutes(-1), DateTime.UtcNow.AddMinutes(1));

        var location = response.Headers.Location!;
        var path = location.IsAbsoluteUri ? location.AbsolutePath : location.OriginalString;
        Assert.Equal($"{OrdersPath}/{order.Id}", path);
        AssertSameJson(json, await (await GetAsync(path, an.Token)).Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task ORD_CREATE_02_decrements_stock()
    {
        var p1 = await CreateAsync(("stock", 5));
        var p2 = await CreateAsync(("stock", 3));
        var an = await RegisterCustomerAsync();

        await PlaceOrderAsync(an.Token, (p1.Id, 2), (p2.Id, 1));

        Assert.Equal(3, await StockAsync(p1.Id));
        Assert.Equal(2, await StockAsync(p2.Id));
    }

    [Fact]
    public async Task ORD_CREATE_03_ignores_client_prices()
    {
        var p1 = await CreateAsync(("price", 1499.00m));
        var an = await RegisterCustomerAsync();
        var body = OrderBody();
        body["items"] = new[] { new { productId = p1.Id, quantity = 1, unitPrice = 1m } };
        body["total"] = 1m;

        var response = await PostOrderAsync(body, an.Token);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var order = (await response.Content.ReadFromJsonAsync<Order>())!;
        Assert.Equal(1499.00m, order.Items.Single().UnitPrice);
        Assert.Equal(1499.00m, order.Total);
    }

    [Fact]
    public async Task ORD_CREATE_04_items_keep_snapshot_after_product_edit()
    {
        var p1 = await CreateAsync(("sku", "P1"), ("name", "Old name"), ("price", 1499.00m));
        var an = await RegisterCustomerAsync();
        var order = await PlaceOrderAsync(an.Token, (p1.Id, 1));

        var edit = await PutAsync(p1.Id, await BodyAsync(("sku", "P1"), ("name", "New name"), ("price", 999.00m)));
        Assert.Equal(HttpStatusCode.OK, edit.StatusCode);

        var item = (await GetOrderAsync(order.Id, an.Token)).Items.Single();
        Assert.Equal("Old name", item.ProductName);
        Assert.Equal(1499.00m, item.UnitPrice);
    }

    [Fact]
    public async Task ORD_CREATE_05_short_stock_returns_409_and_changes_nothing()
    {
        var p1 = await CreateAsync(("stock", 5));
        var p2 = await CreateAsync(("stock", 1));
        var an = await RegisterCustomerAsync();

        var response = await PostOrderAsync(OrderBody((p1.Id, 2), (p2.Id, 2)), an.Token);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var problem = JsonNode.Parse(await response.Content.ReadAsStringAsync())!;
        Assert.Equal("Not enough stock.", (string)problem["title"]!);
        Assert.Equal([p2.Id], problem["productIds"]!.AsArray().Select(n => (int)n!));
        Assert.Equal(0, await AllOrdersCountAsync());
        Assert.Equal(5, await StockAsync(p1.Id));
        Assert.Equal(1, await StockAsync(p2.Id));
    }

    [Fact]
    public async Task ORD_CREATE_06_concurrent_orders_for_last_unit_never_oversell()
    {
        var p1 = await CreateAsync(("stock", 1));
        var an = await RegisterCustomerAsync("an@example.com");
        var binh = await RegisterCustomerAsync("binh@example.com");

        var responses = await Task.WhenAll(
            PostOrderAsync(OrderBody((p1.Id, 1)), an.Token),
            PostOrderAsync(OrderBody((p1.Id, 1)), binh.Token));

        Assert.Equal([HttpStatusCode.Created, HttpStatusCode.Conflict], responses.Select(r => r.StatusCode).Order());
        Assert.Equal(0, await StockAsync(p1.Id));
        Assert.Equal(1, await AllOrdersCountAsync());
    }

    [Fact]
    public async Task ORD_CREATE_07_can_buy_exactly_the_stock()
    {
        var p1 = await CreateAsync(("stock", 2));
        var an = await RegisterCustomerAsync();

        await PlaceOrderAsync(an.Token, (p1.Id, 2));

        Assert.Equal(0, await StockAsync(p1.Id));
    }

    [Fact]
    public async Task ORD_CREATE_08_no_lines_returns_400()
    {
        var an = await RegisterCustomerAsync();

        await RegisterTests.AssertValidationErrorAsync(await PostOrderAsync(OrderBody(), an.Token), "items");
    }

    [Fact]
    public async Task ORD_CREATE_09_more_than_20_lines_returns_400()
    {
        var an = await RegisterCustomerAsync();
        var lines = Enumerable.Range(1, 21).Select(i => (i, 1)).ToArray();

        await RegisterTests.AssertValidationErrorAsync(await PostOrderAsync(OrderBody(lines), an.Token), "items");
    }

    [Fact]
    public async Task ORD_CREATE_10_duplicate_product_lines_return_400()
    {
        var p1 = await CreateAsync();
        var an = await RegisterCustomerAsync();

        await RegisterTests.AssertValidationErrorAsync(await PostOrderAsync(OrderBody((p1.Id, 1), (p1.Id, 2)), an.Token), "items");
    }

    [Fact]
    public async Task ORD_CREATE_11_quantity_outside_1_to_99_returns_400()
    {
        var p1 = await CreateAsync(("stock", 200));
        var an = await RegisterCustomerAsync();

        await RegisterTests.AssertValidationErrorAsync(await PostOrderAsync(OrderBody((p1.Id, 0)), an.Token), "items[0].quantity");
        await RegisterTests.AssertValidationErrorAsync(await PostOrderAsync(OrderBody((p1.Id, 100)), an.Token), "items[0].quantity");
    }

    [Fact]
    public async Task ORD_CREATE_12_unknown_product_returns_400()
    {
        var an = await RegisterCustomerAsync();

        await RegisterTests.AssertValidationErrorAsync(await PostOrderAsync(OrderBody((999, 1)), an.Token), "items[0].productId");
    }

    [Fact]
    public async Task ORD_CREATE_13_inactive_product_returns_400()
    {
        var p1 = await CreateAsync(("stock", 5));
        var p2 = await CreateAsync(("isActive", false));
        var an = await RegisterCustomerAsync();

        var response = await PostOrderAsync(OrderBody((p1.Id, 1), (p2.Id, 1)), an.Token);

        await RegisterTests.AssertValidationErrorAsync(response, "items[1].productId");
        Assert.Equal(5, await StockAsync(p1.Id));
    }

    [Fact]
    public async Task ORD_CREATE_14_blank_shipping_name_and_address_return_400()
    {
        var p1 = await CreateAsync();
        var an = await RegisterCustomerAsync();
        var body = OrderBody((p1.Id, 1));
        body["shippingName"] = "  ";
        body["shippingAddress"] = "";

        await RegisterTests.AssertValidationErrorAsync(await PostOrderAsync(body, an.Token), "shippingName", "shippingAddress");
    }

    [Fact]
    public async Task ORD_CREATE_15_bad_phone_returns_400()
    {
        var p1 = await CreateAsync();
        var an = await RegisterCustomerAsync();

        foreach (var phone in new[] { "12345", "09abc12345" })
        {
            var body = OrderBody((p1.Id, 1));
            body["shippingPhone"] = phone;
            await RegisterTests.AssertValidationErrorAsync(await PostOrderAsync(body, an.Token), "shippingPhone");
        }
    }

    [Fact]
    public async Task ORD_CREATE_16_without_token_returns_401()
    {
        var p1 = await CreateAsync(("stock", 5));

        var response = await PostOrderAsync(OrderBody((p1.Id, 1)), null);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal(0, await AllOrdersCountAsync());
        Assert.Equal(5, await StockAsync(p1.Id));
    }

    [Fact]
    public async Task ORD_CREATE_17_admin_can_order_for_themselves()
    {
        var p1 = await CreateAsync();
        var adminToken = (await TokenAsync("admin"))!;

        var response = await PostOrderAsync(OrderBody((p1.Id, 1)), adminToken);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal(new JsonWebToken(adminToken).Subject, (await response.Content.ReadFromJsonAsync<Order>())!.UserId);
    }

    [Fact]
    public async Task ORD_CREATE_18_charges_the_active_sale_price()
    {
        var p1 = await CreateAsync(("price", 2000m));
        await SetSaleAsync(p1.Id, 1700m);
        var an = await RegisterCustomerAsync();

        var order = await PlaceOrderAsync(an.Token, (p1.Id, 2));

        Assert.Equal(1700m, order.Items.Single().UnitPrice);
        Assert.Equal(3400m, order.Total);
    }

    [Fact]
    public async Task ORD_CREATE_19_charges_the_regular_price_after_the_sale_ended()
    {
        var p1 = await CreateAsync(("price", 2000m));
        await SetSaleAsync(p1.Id, 1700m, endsAt: DateTime.UtcNow.AddDays(-1));
        var an = await RegisterCustomerAsync();

        Assert.Equal(2000m, (await PlaceOrderAsync(an.Token, (p1.Id, 1))).Items.Single().UnitPrice);
    }

    [Fact]
    public async Task ORD_CREATE_20_order_keeps_the_sale_price_after_the_sale_is_disabled()
    {
        var p1 = await CreateAsync(("price", 2000m));
        await SetSaleAsync(p1.Id, 1700m);
        var an = await RegisterCustomerAsync();
        var placed = await PlaceOrderAsync(an.Token, (p1.Id, 1));

        await SetSaleAsync(p1.Id, 1700m, isEnabled: false);

        var order = await GetOrderAsync(placed.Id, an.Token);
        Assert.Equal(1700m, order.Items.Single().UnitPrice);
        Assert.Equal(1700m, order.Total);
    }

    [Fact]
    public async Task ORD_CREATE_21_changed_price_returns_409_and_writes_nothing()
    {
        var p1 = await CreateAsync(("price", 2000m), ("stock", 5));
        var an = await RegisterCustomerAsync();
        var body = OrderBody((p1.Id, 1));
        body["expectedTotal"] = 1700m;

        var response = await PostOrderAsync(body, an.Token);

        await AssertConflictAsync(response, "Prices have changed.");
        Assert.Equal(2000m, (decimal)JsonNode.Parse(await response.Content.ReadAsStringAsync())!["total"]!);
        Assert.Equal(0, await AllOrdersCountAsync());
        Assert.Equal(5, await StockAsync(p1.Id));
    }

    [Fact]
    public async Task ORD_CREATE_22_matching_expected_total_is_accepted()
    {
        var p1 = await CreateAsync(("price", 2000m));
        await SetSaleAsync(p1.Id, 1700m);
        var an = await RegisterCustomerAsync();
        var body = OrderBody((p1.Id, 1));
        body["expectedTotal"] = 1700m;

        var response = await PostOrderAsync(body, an.Token);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal(1700m, (await response.Content.ReadFromJsonAsync<Order>())!.Total);
    }
}
