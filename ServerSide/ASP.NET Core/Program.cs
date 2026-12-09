using Microsoft.AspNetCore.HttpOverrides;

var builder = WebApplication.CreateBuilder(args);

// Public base path of the app behind the load balancer (override with the BasePath setting).
var basePath = builder.Configuration["BasePath"] ?? "/angular-multiformat-viewer";

builder.Services.AddControllers()
    .AddNewtonsoftJson(options =>
        options.SerializerSettings.ContractResolver = new Newtonsoft.Json.Serialization.DefaultContractResolver());

// The Google load balancer and Azure App Service front end forward the original scheme, host and client IP.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor
                             | ForwardedHeaders.XForwardedProto
                             | ForwardedHeaders.XForwardedHost;
    // The proxies are not on loopback, so trust the platform's forwarded headers.
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

var app = builder.Build();

app.UseForwardedHeaders();

// Serves the app under /angular-multiformat-viewer. Requests that arrive without the
// prefix (when the load balancer strips it) are handled as well.
app.UsePathBase(basePath);

// Routing must come after UsePathBase so the prefix is already removed when endpoints are matched.
app.UseRouting();

// Angular build output (wwwroot).
app.UseDefaultFiles();
app.UseStaticFiles();

app.UseAuthorization();

app.MapControllers();

// Deep links such as /angular-multiformat-viewer/pdf return the Angular entry page.
app.MapFallbackToFile("index.html");

app.Run();
