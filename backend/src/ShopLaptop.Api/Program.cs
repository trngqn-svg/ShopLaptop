using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.ModelBinding.Metadata;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using ShopLaptop.Api;
using ShopLaptop.Core.AiInsights;
using ShopLaptop.Core.Auth;
using ShopLaptop.Core.Catalog;
using ShopLaptop.Core.Chat;
using ShopLaptop.Core.Customers;
using ShopLaptop.Core.Dashboard;
using ShopLaptop.Core.Exceptions;
using ShopLaptop.Core.Favorites;
using ShopLaptop.Core.Orders;
using ShopLaptop.Core.Promotions;
using ShopLaptop.Core.Reviews;
using ShopLaptop.Infrastructure.AiInsights;
using ShopLaptop.Infrastructure.Auth;
using ShopLaptop.Infrastructure.Catalog;
using ShopLaptop.Infrastructure.Chat;
using ShopLaptop.Infrastructure.Data;
using ShopLaptop.Infrastructure.Customers;
using ShopLaptop.Infrastructure.Dashboard;
using ShopLaptop.Infrastructure.Favorites;
using ShopLaptop.Infrastructure.Identity;
using ShopLaptop.Infrastructure.Orders;
using ShopLaptop.Infrastructure.Promotions;
using ShopLaptop.Infrastructure.Reviews;

DotEnv.Load();

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>((sp, options) =>
    options.UseNpgsql(sp.GetRequiredService<IConfiguration>().GetConnectionString("Default")));

builder.Services.AddIdentityCore<AppUser>(o => o.User.RequireUniqueEmail = true)
    .AddRoles<IdentityRole>()
    .AddEntityFrameworkStores<AppDbContext>();

builder.Services.AddOptions<JwtOptions>()
    .Bind(builder.Configuration.GetSection("Jwt"))
    .Validate(o => o.Key.Length >= 32 && o.Issuer != "" && o.Audience != "", "Jwt:Key (>= 32 chars), Jwt:Issuer and Jwt:Audience are required.")
    .ValidateOnStart();
builder.Services.AddScoped<SessionIssuer>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IProfileService, ProfileService>();

// Validates the access tokens AuthService issues. Claims keep their JWT names ("sub", "role").
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer();
builder.Services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
    .Configure<IOptions<JwtOptions>>((o, jwt) =>
    {
        o.MapInboundClaims = false;
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidIssuer = jwt.Value.Issuer,
            ValidAudience = jwt.Value.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Value.Key)),
            ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
            NameClaimType = "sub",
            RoleClaimType = "role",
        };
    });

builder.Services.AddScoped<INamedEntityService<BrandDto>>(sp => new NamedEntityService<Brand, BrandDto>(
    sp.GetRequiredService<AppDbContext>(), "Brand", b => new BrandDto(b.Id, b.Name, b.Slug)));
builder.Services.AddScoped<INamedEntityService<CategoryDto>>(sp => new NamedEntityService<Category, CategoryDto>(
    sp.GetRequiredService<AppDbContext>(), "Category", c => new CategoryDto(c.Id, c.Name, c.Slug)));

builder.Services.AddScoped<IProductService, ProductService>();
builder.Services.AddScoped<IOrderService, OrderService>();
builder.Services.AddScoped<IPromotionService, PromotionService>();
builder.Services.AddScoped<IReviewService, ReviewService>();
builder.Services.AddScoped<IFavoriteService, FavoriteService>();
builder.Services.AddScoped<IDashboardService, DashboardService>();
builder.Services.AddScoped<ICustomerService, CustomerService>();
builder.Services.AddScoped<IAiInsightsService, AiInsightsService>();

builder.Services.Configure<ChatOptions>(builder.Configuration.GetSection("Chat"));
builder.Services.Configure<GeminiOptions>(builder.Configuration.GetSection("Gemini"));
builder.Services.AddSingleton<ChatDailyLimit>();
builder.Services.AddHttpClient<IChatModel, GeminiChatModel>();
builder.Services.AddScoped<IChatService, ChatService>();

builder.Services.AddProblemDetails(options => options.CustomizeProblemDetails = ctx =>
{
    // Domain exceptions carry a message meant for the client; anything else stays a bare 500.
    var error = ctx.HttpContext.Features.Get<IExceptionHandlerFeature>()?.Error;
    if (error is DomainException) ctx.ProblemDetails.Title = error.Message;
    if (error is ValidationException v) ctx.ProblemDetails.Extensions["errors"] = v.Errors;
    if (error is InsufficientStockException stock) ctx.ProblemDetails.Extensions["productIds"] = stock.ProductIds;
    if (error is PricesChangedException prices) ctx.ProblemDetails.Extensions["total"] = prices.Total;
    if (error is ReviewNotAllowedException review) ctx.ProblemDetails.Extensions["reasonCode"] = review.ReasonCode.ToString();
    if (error is PromotionNotUsableException promotion)
    {
        ctx.ProblemDetails.Extensions["reasonCode"] = promotion.ReasonCode.ToString();
        if (promotion.MinSubtotal is not null) ctx.ProblemDetails.Extensions["minSubtotal"] = promotion.MinSubtotal;
    }
    if (error is ChatLimitException limit) ctx.HttpContext.Response.Headers.RetryAfter = ((int)Math.Ceiling(limit.RetryAfter.TotalSeconds)).ToString();
});

// Validation error keys use the JSON (camelCase) names: errors.email, not errors.Email.
builder.Services.AddControllers(o => o.ModelMetadataDetailsProviders.Add(new SystemTextJsonValidationMetadataProvider()));
builder.Services.AddOpenApi();

var app = builder.Build();

app.UseExceptionHandler(new ExceptionHandlerOptions
{
    StatusCodeSelector = ex => ex switch
    {
        NotFoundException => StatusCodes.Status404NotFound,
        UnauthorizedException => StatusCodes.Status401Unauthorized,
        ConflictException or InsufficientStockException or PricesChangedException or ReviewNotAllowedException
            or PromotionNotUsableException or DbUpdateConcurrencyException => StatusCodes.Status409Conflict,
        ValidationException => StatusCodes.Status400BadRequest,
        ChatLimitException => StatusCodes.Status429TooManyRequests,
        ChatUnavailableException => StatusCodes.Status503ServiceUnavailable,
        _ => StatusCodes.Status500InternalServerError,
    },
});
app.UseStatusCodePages();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

await IdentitySeeder.SeedAsync(app.Services, app.Configuration["Seed:AdminEmail"], app.Configuration["Seed:AdminPassword"]);

app.Run();
