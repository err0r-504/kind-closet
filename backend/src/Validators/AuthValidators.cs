using FluentValidation;
using kind_closet.Models.DTOs;

namespace kind_closet.Validators;

public class RegisterRequestValidator : AbstractValidator<RegisterRequest>
{
    public RegisterRequestValidator()
    {
        RuleFor(x => x.EmailOrPhone)
            .NotEmpty().WithMessage("Укажите email или номер телефона.")
            .MaximumLength(256)
            .Must(ValidationExtensions.BeValidEmailOrPhone)
            .WithMessage("Введите корректный email или телефон (10–15 цифр).");

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("Пароль обязателен.")
            .MinimumLength(8).WithMessage("Пароль должен содержать минимум 8 символов.")
            .MaximumLength(128);

        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Имя обязательно.")
            .Length(2, 100)
            .MustNotContainHtml();

        RuleFor(x => x.City)
            .NotEmpty().WithMessage("Город обязателен.")
            .Length(2, 100)
            .MustNotContainHtml();
    }
}

public class LoginRequestValidator : AbstractValidator<LoginRequest>
{
    public LoginRequestValidator()
    {
        RuleFor(x => x.EmailOrPhone).NotEmpty().MaximumLength(256);
        RuleFor(x => x.Password).NotEmpty().MaximumLength(128);
    }
}

public class RefreshTokenRequestValidator : AbstractValidator<RefreshTokenRequest>
{
    public RefreshTokenRequestValidator()
    {
        RuleFor(x => x.RefreshToken).NotEmpty().MaximumLength(512);
    }
}

public class OAuthLoginRequestValidator : AbstractValidator<OAuthLoginRequest>
{
    public OAuthLoginRequestValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(1024);
        RuleFor(x => x.RedirectUri)
            .NotEmpty()
            .Must(uri => Uri.TryCreate(uri, UriKind.Absolute, out _))
            .WithMessage("Некорректный RedirectUri.");
    }
}