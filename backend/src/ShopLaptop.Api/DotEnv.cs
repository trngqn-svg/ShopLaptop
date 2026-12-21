namespace ShopLaptop.Api;

// Loads backend/.env into environment variables so ASP.NET Core config picks them up (KEY__SUB=value → Key:Sub).
// Real environment variables win, so prod (no .env file) just sets them normally.
public static class DotEnv
{
    public static void Load()
    {
        var path = Find(AppContext.BaseDirectory);
        if (path is null) return;

        foreach (var raw in File.ReadAllLines(path))
        {
            var line = raw.Trim();
            if (line.Length == 0 || line.StartsWith('#')) continue;
            var eq = line.IndexOf('=');
            if (eq <= 0) continue;

            var key = line[..eq].Trim();
            var value = line[(eq + 1)..].Trim();
            if (value.Length >= 2 && (value[0] == '"' || value[0] == '\'') && value[^1] == value[0])
                value = value[1..^1];

            if (Environment.GetEnvironmentVariable(key) is null)
                Environment.SetEnvironmentVariable(key, value);
        }
    }

    // Walks up from the build output (bin/Debug/net10.0) so the API, dotnet-ef and the tests all find backend/.env.
    private static string? Find(string start)
    {
        for (var dir = new DirectoryInfo(start); dir is not null; dir = dir.Parent)
        {
            var file = Path.Combine(dir.FullName, ".env");
            if (File.Exists(file)) return file;
        }
        return null;
    }
}
