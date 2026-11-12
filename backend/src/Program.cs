using System.Text;
using kind_closet.Data;
using kind_closet.Hubs;
using kind_closet.Services.Interfaces;
using kind_closet.Services.Implementations;
using Amazon.S3;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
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

// Регистрация нашего сервиса
builder.Services.AddScoped<IImageService, ImageService>();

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
    });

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
});

builder.Services.AddAuthorization();

// 5. CORS для взаимодействия с фронтендом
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

var app = builder.Build();

// 6. Pipeline: Swagger JSON + Scalar UI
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
app.MapHub<ChatHub>("/hubs/chat");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();