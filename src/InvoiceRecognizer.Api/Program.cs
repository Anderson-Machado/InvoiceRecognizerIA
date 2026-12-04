using Jering.Javascript.NodeJS;

var builder = WebApplication.CreateBuilder(args);

var repoRoot = Path.GetFullPath(Path.Combine(builder.Environment.ContentRootPath, "..", ".."));
var libPath = Path.Combine(repoRoot, "lib");

builder.Services.AddNodeJS();
builder.Services.Configure<NodeJSProcessOptions>(options =>
{
    options.ProjectPath = libPath;
});

var app = builder.Build();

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
