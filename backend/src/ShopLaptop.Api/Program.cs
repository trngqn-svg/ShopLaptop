using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using ShopLaptop.Api;
using ShopLaptop.Core.Exceptions;
using ShopLaptop.Infrastructure.Data;
using ShopLaptop.Infrastructure.Identity;

DotEnv.Load();

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>((sp, options) =>
    options.UseNpgsql(sp.GetRequiredService<IConfiguration>().GetConnectionString("Default")));

builder.Services.AddIdentityCore<AppUser>()
    .AddRoles<IdentityRole>()
    .AddEntityFrameworkStores<AppDbContext>();

builder.Services.AddProblemDetails(options => options.CustomizeProblemDetails = ctx =>
{
    // Domain exceptions carry a message meant for the client; anything else stays a bare 500.
    var error = ctx.HttpContext.Features.Get<IExceptionHandlerFeature>()?.Error;
    if (error is DomainException) ctx.ProblemDetails.Detail = error.Message;
    if (error is ValidationException v) ctx.ProblemDetails.Extensions["errors"] = v.Errors;
});

builder.Services.AddControllers();
builder.Services.AddOpenApi();

var app = builder.Build();

app.UseExceptionHandler(new ExceptionHandlerOptions
{
    StatusCodeSelector = ex => ex switch
    {
        NotFoundException => StatusCodes.Status404NotFound,
        ConflictException or DbUpdateConcurrencyException => StatusCodes.Status409Conflict,
        ValidationException => StatusCodes.Status400BadRequest,
        _ => StatusCodes.Status500InternalServerError,
    },
});
app.UseStatusCodePages();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();
app.UseAuthorization();
app.MapControllers();

await IdentitySeeder.SeedAsync(app.Services, app.Configuration["Seed:AdminEmail"], app.Configuration["Seed:AdminPassword"]);

app.Run();
