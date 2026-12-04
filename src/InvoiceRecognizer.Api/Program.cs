using System.Text.Json;
using InvoiceRecognizer.Api;
using Jering.Javascript.NodeJS;

var builder = WebApplication.CreateBuilder(args);

var repoRoot = Path.GetFullPath(Path.Combine(builder.Environment.ContentRootPath, "..", ".."));
var libPath = Path.Combine(repoRoot, "lib");
var connectionString = builder.Configuration.GetConnectionString("InvoiceRecognizer")
    ?? throw new InvalidOperationException("Connection string InvoiceRecognizer is missing.");

var invoiceDb = new InvoiceDb(connectionString, repoRoot);
invoiceDb.EnsureCreated();
PublishPointedVersion(invoiceDb, repoRoot);

builder.Services.AddNodeJS();
builder.Services.Configure<NodeJSProcessOptions>(options =>
{
    options.ProjectPath = libPath;
});
builder.Services.AddSingleton(invoiceDb);

var app = builder.Build();

app.MapGet("/api/model", (InvoiceDb db) =>
{
    var published = db.GetPublishedVersion();
    if (published is null)
    {
        return Results.Ok(new { published = (object?)null });
    }

    return Results.Ok(new
    {
        published = new
        {
            published.Id,
            published.Name,
            published.Folder,
            published.Accuracy,
            published.CreatedAt
        }
    });
});

app.MapGet("/api/health", async (INodeJSService nodeJs) =>
{
    var node = await nodeJs.InvokeFromFileAsync<string>("bridge.cjs", "ping");
    if (!string.Equals(node, "ok", StringComparison.Ordinal))
    {
        return Results.Problem(statusCode: StatusCodes.Status500InternalServerError);
    }

    return Results.Ok(new { status = "ok", node = "ok" });
});

app.Run();

static void PublishPointedVersion(InvoiceDb db, string repoRoot)
{
    if (db.GetPublishedVersion() is not null)
    {
        return;
    }

    var pointerPath = Path.Combine(repoRoot, "models", "published.txt");
    if (!File.Exists(pointerPath))
    {
        return;
    }

    var folder = File.ReadAllText(pointerPath).Trim();
    var resultPath = Path.Combine(repoRoot, folder.Replace('/', Path.DirectorySeparatorChar), "result.json");
    using var result = JsonDocument.Parse(File.ReadAllText(resultPath));
    var root = result.RootElement;
    var name = root.GetProperty("name").GetString()
        ?? throw new InvalidOperationException("result.json has no name.");
    var resultFolder = root.GetProperty("folder").GetString()
        ?? throw new InvalidOperationException("result.json has no folder.");
    var accuracy = root.GetProperty("accuracy").GetDouble();
    db.PublishVersion(name, resultFolder, accuracy);
}
