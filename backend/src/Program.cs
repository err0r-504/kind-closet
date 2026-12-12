using System.Text;
using kind_closet.Data;
using kind_closet.Hubs;
using kind_closet.Services.Interfaces;
using kind_closet.Services.Implementations;
using kind_closet.Validators;
using Amazon.S3;
using FluentValidation;
using FluentValidation.AspNetCore;
using kind_closet.Auth;
using kind_closet.Data.Interceptors;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using StackExchange.Redis;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// Контроллеры
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

// PostgreSQL + EF Core
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(connectionString));

// Redis
builder.Services.AddStackExchangeRedisCache(options =>
{
    options.Configuration = builder.Configuration.GetConnectionString("Redis");
    options.InstanceName = "KindCloset_";
});

// Настройка клиента AWS S3 для SeaweedFS
var s3Config = builder.Configuration.GetSection("S3Storage");
builder.Services.AddSingleton<IAmazonS3>(sp =>
{
    var config = new AmazonS3Config
    {
        ServiceURL = s3Config["ServiceURL"],
        ForcePathStyle = s3Config.GetValue<bool>("ForcePathStyle") // Обязательно для SeaweedFS/LocalStack
    };
    return new AmazonS3Client(s3Config["AccessKey"], s3Config["SecretKey"], config);
});

// SignalR
builder.Services.AddSignalR();

// JWT Аутентификация
// Регистрация сервисов
builder.Services.AddScoped<IJwtTokenService, JwtTokenService>();

// Настройка JWT Аутентификации
var jwtSettings = builder.Configuration.GetSection("JwtSettings");
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtSettings["Issuer"],
            ValidateAudience = true,
            ValidAudience = jwtSettings["Audience"],
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings["Secret"]!))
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
    })
    .AddScheme<AuthenticationSchemeOptions, PartnerApiKeyAuthenticationHandler>(
        PartnerApiKeyDefaults.AuthenticationScheme, _ => { });

// Настройка Swagger для поддержки JWT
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

// CORS для взаимодействия с фронтендом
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

// Redis Pub/Sub
var redisConnectionString = builder.Configuration.GetConnectionString("Redis") ?? "localhost:6379";
builder.Services.AddSingleton<IConnectionMultiplexer>(_ =>
{
    var options = ConfigurationOptions.Parse(redisConnectionString);
    options.AbortOnConnectFail = false;
    return ConnectionMultiplexer.Connect(options);
});

// Services
builder.Services.AddScoped<IImageService, ImageService>();
builder.Services.AddSingleton<IRedisEventPublisher, RedisEventPublisher>();
builder.Services.AddHostedService<ListingStatusSubscriberService>();
builder.Services.AddScoped<ITransferService, TransferService>();
builder.Services.AddScoped<IRefreshTokenService, RefreshTokenService>();
builder.Services.AddScoped<IEmailService, SmtpEmailService>();
builder.Services.AddScoped<IAuthActionTokenService, RedisAuthActionTokenService>();
builder.Services.AddHttpClient<IVkOAuthService, VkOAuthService>();
builder.Services.AddScoped<IExchangePointOperationsService, ExchangePointOperationsService>();
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<AuditLogInterceptor>();
builder.Services.AddScoped<IAdminService, AdminService>();
builder.Services.AddScoped<IPartnerService, PartnerService>();

builder.Services.AddDbContext<AppDbContext>((sp, options) =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection"))
        .AddInterceptors(sp.GetRequiredService<AuditLogInterceptor>()));

// Validators
builder.Services.AddFluentValidationAutoValidation();
builder.Services.AddValidatorsFromAssemblyContaining<RegisterRequestValidator>();
builder.Services.AddSingleton<IInputSanitizer, InputSanitizer>();

var app = builder.Build();

// Автомиграции при старте сервиса
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    if (db.Database.IsRelational())
    {
        await db.Database.MigrateAsync();
    }

    await DbSeeder.SeedAsync(db);
}

// Pipeline: Swagger JSON + Scalar UI
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();

    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "Kind Closet API v1");
    });
    
    app.UseSwagger(options =>
    {
        options.RouteTemplate = "openapi/{documentName}.json";
    });

    // Интерактивная документация Scalar по адресу /docs
    app.MapScalarApiReference(options =>
    {
        options.WithTitle("Kind Closet API")
               .WithTheme(ScalarTheme.Mars)
               .WithOpenApiRoutePattern("/openapi/v1.json");
    });
}

app.UseCors("FrontendPolicy");

app.UseAuthentication();
app.UseAuthorization();

app.MapHub<ChatHub>("/hubs/chat");
app.MapControllers();

app.Run();