using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;
using ShopLaptop.Core;
using ShopLaptop.Core.Exceptions;
using ShopLaptop.Tests.Support;

namespace ShopLaptop.Tests.Api.Platform;

// Platform checks for step 0: the global exception handler and the test fixture itself.
public class ErrorHandlingTests(ApiFactory factory) : ApiTestBase(factory)
{
    private HttpClient ClientWithThrowController() => Factory
        .WithWebHostBuilder(b => b.ConfigureServices(s =>
            s.AddControllers().AddApplicationPart(typeof(ThrowController).Assembly)))
        .CreateClient();

    [Theory]
    [InlineData("not-found", HttpStatusCode.NotFound)]
    [InlineData("conflict", HttpStatusCode.Conflict)]
    [InlineData("validation", HttpStatusCode.BadRequest)]
    [InlineData("boom", HttpStatusCode.InternalServerError)]
    public async Task Exceptions_map_to_problem_details(string kind, HttpStatusCode expected)
    {
        var response = await ClientWithThrowController().GetAsync($"/api/__test/throw/{kind}");

        Assert.Equal(expected, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>();
        Assert.Equal((int)expected, problem!.Status);
        if (expected == HttpStatusCode.InternalServerError)
            Assert.DoesNotContain("secret internal detail", await response.Content.ReadAsStringAsync());
        if (expected == HttpStatusCode.BadRequest)
            Assert.Equal(["Required."], problem.Errors["name"]);
    }

    [Fact]
    public async Task Unknown_route_returns_problem_details_404()
    {
        var response = await Client.GetAsync("/api/does-not-exist");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Fixture_starts_with_roles_seeded_and_no_users()
    {
        using var scope = Factory.Services.CreateScope();
        var roles = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();

        foreach (var role in Roles.All) Assert.True(await roles.RoleExistsAsync(role));
        Assert.Empty(scope.ServiceProvider.GetRequiredService<UserManager<ShopLaptop.Infrastructure.Identity.AppUser>>().Users);
    }
}

[ApiController]
[Route("api/__test/throw")]
public class ThrowController : ControllerBase
{
    [HttpGet("{kind}")]
    public IActionResult Throw(string kind) => kind switch
    {
        "not-found" => throw new NotFoundException("Nope."),
        "conflict" => throw new ConflictException("Clash."),
        "validation" => throw new ValidationException(new Dictionary<string, string[]> { ["name"] = ["Required."] }),
        _ => throw new InvalidOperationException("secret internal detail"),
    };
}
