namespace ShopLaptop.Infrastructure.Chat;

// Config section "Chat".
public sealed class ChatOptions
{
    public int GuestDailyLimit { get; init; } = 10;
    public int UserDailyLimit { get; init; } = 30;
    public int TimeoutSeconds { get; init; } = 30;
}

// Config section "Gemini" (Gemini__ApiKey etc. in .env).
public sealed class GeminiOptions
{
    public string ApiKey { get; init; } = "";
    public string Model { get; init; } = "gemini-3.6-flash";
    public string FallbackModel { get; init; } = "gemini-3.5-flash-lite"; // empty = none
    public int RetryDelaySeconds { get; init; } = 1;
    public int MainTimeoutSeconds { get; init; } = 12;
}
