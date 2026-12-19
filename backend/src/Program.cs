using System.Text;
using Amazon.S3;
using FluentValidation;
using FluentValidation.AspNetCore;
using kind_closet.Auth;
using kind_closet.Data;
using kind_closet.Data.Interceptors;
using kind_closet.Hubs;
using kind_closet.Middlewares;
using kind_closet.Models.Options;
using kind_closet.Services.Implementations;
using kind_closet.Services.Interfaces;
using kind_closet.Validators;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Scalar.AspNetCore;
using StackExchange.Redis;

var builder = WebApplication.CreateBuilder(args);

// Контроллеры
builder.Services.AddControllers();
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddHttpContextAccessor();

// Options
builder.Services.AddOptions<JwtOptions>()
    .Bind(builder.Configuration.GetSection(JwtOptions.SectionName))
    .ValidateDataAnnotations()
    .ValidateOnStart();

builder.Services.AddOptions<PointsOptions>()
    .Bind(builder.Configuration.GetSection(PointsOptions.SectionName))
    .ValidateDataAnnotations()
    .ValidateOnStart();

// PostgreSQL + EF Core (единая регистрация с AuditLogInterceptor)
builder.Services.AddScoped<AuditLogInterceptor>();
builder.Services.AddDbContext<AppDbContext>((sp, options) =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection"))
        .AddInterceptors(sp.GetRequiredService<AuditLogInterceptor>()));

// Redis (кэш + Pub/Sub)
var redisConnectionString = builder.Configuration.GetConnectionString("Redis") ?? "localhost:6379";
builder.Services.AddStackExchangeRedisCache(options =>
{
    options.Configuration = redisConnectionString;
    options.InstanceName = "KindCloset_";
});
builder.Services.AddSingleton<IConnectionMultiplexer>(_ =>
{
    var options = ConfigurationOptions.Parse(redisConnectionString);
    options.AbortOnConnectFail = false;
    return ConnectionMultiplexer.Connect(options);
});

// AWS S3 (SeaweedFS)
var s3Config = builder.Configuration.GetSection("S3Storage");
builder.Services.AddSingleton<IAmazonS3>(_ =>
{
    var config = new AmazonS3Config
    {
        ServiceURL = s3Config["ServiceURL"],
        ForcePathStyle = s3Config.GetValue<bool>("ForcePathStyle")
    };
    return new AmazonS3Client(s3Config["AccessKey"], s3Config["SecretKey"], config);
});
builder.Services.AddSingleton<IS3UrlHelper, S3UrlHelper>();

// SignalR
builder.Services.AddSignalR();

// Аутентификация: JWT + Partner API Key
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer()
    .AddScheme<AuthenticationSchemeOptions, PartnerApiKeyAuthenticationHandler>(
        PartnerApiKeyDefaults.AuthenticationScheme, _ => { });

builder.Services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
    .Configure<IOptions<JwtOptions>>((options, jwtAccessor) =>
    {
        var jwt = jwtAccessor.Value;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwt.Issuer,
            ValidateAudience = true,
            ValidAudience = jwt.Audience,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Secret))
        };

        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var accessToken = context.Request.Query["access_token"];
                var path = context.HttpContext.Request.Path;
                if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs"))
                {
                    context.Token = accessToken;
                }
                return Task.CompletedTask;
            }
        };
    });

// Swagger / OpenAPI
builder.Services.AddSwaggerGen(c =>
{
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "Введите JWT токен: Bearer {token}",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
    c.AddSecurityDefinition("PartnerApiKey", new OpenApiSecurityScheme
    {
        Description = "API-ключ партнёра в заголовке X-Partner-Api-Key",
        Name = PartnerApiKeyDefaults.HeaderName,
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey
    });
});

builder.Services.AddAuthorization();

// CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        var origins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
        policy.WithOrigins(origins)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

// Services
builder.Services.AddScoped<IJwtTokenService, JwtTokenService>();
builder.Services.AddScoped<IImageService, ImageService>();
builder.Services.AddSingleton<IRedisEventPublisher, RedisEventPublisher>();
builder.Services.AddHostedService<ListingStatusSubscriberService>();
builder.Services.AddScoped<ITransferService, TransferService>();
builder.Services.AddScoped<IRefreshTokenService, RefreshTokenService>();
builder.Services.AddScoped<IEmailService, SmtpEmailService>();
builder.Services.AddScoped<IAuthActionTokenService, RedisAuthActionTokenService>();
builder.Services.AddHttpClient<IVkOAuthService, VkOAuthService>();
builder.Services.AddScoped<IExchangePointOperationsService, ExchangePointOperationsService>();
builder.Services.AddScoped<IAdminService, AdminService>();
builder.Services.AddScoped<IPartnerService, PartnerService>();

// Validators & Sanitizers
builder.Services.AddFluentValidationAutoValidation();
builder.Services.AddValidatorsFromAssemblyContaining<RegisterRequestValidator>();
builder.Services.AddSingleton<IInputSanitizer, InputSanitizer>();

var app = builder.Build();

// Автомиграции и сидинг при старте
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    if (db.Database.IsRelational())
    {
        await db.Database.MigrateAsync();
    }

    await DbSeeder.SeedAsync(db, app.Configuration, app.Environment.IsDevelopment());
}

// Pipeline: Swagger JSON + Swagger UI + Scalar UI (один UseSwagger)
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();

    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "Kind Closet API v1");
    });

    app.MapScalarApiReference(options =>
    {
        options.WithTitle("Kind Closet API")
               .WithTheme(ScalarTheme.Mars)
               .WithOpenApiRoutePattern("/swagger/v1/swagger.json");
    });
}

app.UseExceptionHandler();
app.UseCors("FrontendPolicy");

app.UseAuthentication();
app.UseAuthorization();

app.MapHub<ChatHub>("/hubs/chat");
app.MapControllers();

app.Run();