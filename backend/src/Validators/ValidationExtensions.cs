using System.Text.RegularExpressions;
using FluentValidation;
using kind_closet.Services.Implementations;

namespace kind_closet.Validators;

public static partial class ValidationExtensions
{
    private static readonly InputSanitizer Sanitizer = new();

    [GeneratedRegex(@"^[^@\s]+@[^@\s]+\.[^@\s]+$")]
    private static partial Regex EmailRegex();

    [GeneratedRegex(@"^\+?\d{10,15}$")]
    private static partial Regex PhoneRegex();

    public static IRuleBuilderOptions<T, string?> MustNotContainHtml<T>(
        this IRuleBuilder<T, string?> ruleBuilder)
    {
        return ruleBuilder
            .Must(value => !Sanitizer.ContainsDangerousHtml(value))
            .WithMessage("Поле не должно содержать HTML-теги или потенциально опасные скрипты.");
    }

    public static bool BeValidEmailOrPhone(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return false;

        var trimmed = value.Trim();
        if (trimmed.Contains('@'))
            return EmailRegex().IsMatch(trimmed);

        var digits = new string(trimmed.Where(c => char.IsDigit(c) || c == '+').ToArray());
        return PhoneRegex().IsMatch(digits);
    }
}