using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Middlewares;

public sealed class GlobalExceptionHandler(
    ILogger<GlobalExceptionHandler> logger,
    IHostEnvironment env) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var (statusCode, title, detail) = exception switch
        {
            DbUpdateConcurrencyException => (
                StatusCodes.Status409Conflict,
                "Конфликт параллельного обновления",
                "Данные были изменены другим запросом. Обновите страницу и повторите попытку."),
            KeyNotFoundException ex => (
                StatusCodes.Status404NotFound,
                "Ресурс не найден",
                ex.Message),
            UnauthorizedAccessException ex => (
                StatusCodes.Status403Forbidden,
                "Доступ запрещён",
                ex.Message),
            ArgumentException ex => (
                StatusCodes.Status400BadRequest,
                "Некорректный запрос",
                ex.Message),
            InvalidOperationException ex => (
                StatusCodes.Status409Conflict,
                "Конфликт состояния",
                ex.Message),
            _ => (
                StatusCodes.Status500InternalServerError,
                "Внутренняя ошибка сервера",
                env.IsDevelopment() ? exception.Message : "Произошла непредвиденная ошибка.")
        };

        if (statusCode >= 500)
            logger.LogError(exception, "Необработанное исключение при обработке {Method} {Path}",
                httpContext.Request.Method, httpContext.Request.Path);
        else
            logger.LogWarning(exception, "Ошибка бизнес-логики ({StatusCode}) на {Method} {Path}",
                statusCode, httpContext.Request.Method, httpContext.Request.Path);

        httpContext.Response.StatusCode = statusCode;

        var problem = new ProblemDetails
        {
            Status = statusCode,
            Title = title,
            Detail = detail,
            Instance = httpContext.Request.Path
        };
        problem.Extensions["traceId"] = httpContext.TraceIdentifier;

        await httpContext.Response.WriteAsJsonAsync(problem, cancellationToken);
        return true;
    }
}