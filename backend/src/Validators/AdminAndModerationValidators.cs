using FluentValidation;
using kind_closet.Models.DTOs;

namespace kind_closet.Validators;

public class RequestChangesDtoValidator : AbstractValidator<RequestChangesDto>
{
    public RequestChangesDtoValidator()
    {
        RuleFor(x => x.Comment)
            .NotEmpty().WithMessage("Укажите, какие изменения требуются.")
            .MaximumLength(1000)
            .MustNotContainHtml();
    }
}

public class ResolveComplaintRequestValidator : AbstractValidator<ResolveComplaintRequest>
{
    public ResolveComplaintRequestValidator()
    {
        RuleFor(x => x.Decision)
            .Must(d => d is "Resolved" or "Dismissed")
            .WithMessage("Решение должно быть Resolved или Dismissed.");

        RuleFor(x => x.ResolutionComment)
            .MaximumLength(1000)
            .MustNotContainHtml()
            .When(x => x.ResolutionComment is not null);
    }
}

public class UpsertCategoryRequestValidator : AbstractValidator<UpsertCategoryRequest>
{
    public UpsertCategoryRequestValidator()
    {
        RuleFor(x => x.Name)
            .NotEmpty()
            .MaximumLength(100)
            .MustNotContainHtml();

        RuleFor(x => x.Slug)
            .NotEmpty()
            .MaximumLength(100)
            .Matches("^[a-z0-9-]+$")
            .WithMessage("Slug может содержать только латиницу в нижнем регистре, цифры и дефис.");

        RuleFor(x => x.DefaultWeightKg).GreaterThanOrEqualTo(0);
        RuleFor(x => x.Co2PerKgFactor).GreaterThanOrEqualTo(0);
    }
}

public class UpsertArticleRequestValidator : AbstractValidator<UpsertArticleRequest>
{
    public UpsertArticleRequestValidator()
    {
        RuleFor(x => x.Title)
            .NotEmpty()
            .MaximumLength(200)
            .MustNotContainHtml();

        RuleFor(x => x.Slug)
            .NotEmpty()
            .MaximumLength(200)
            .Matches("^[a-z0-9-]+$")
            .WithMessage("Slug может содержать только латиницу в нижнем регистре, цифры и дефис.");

        RuleFor(x => x.ContentMarkdown)
            .NotEmpty()
            .MaximumLength(20000);

        RuleFor(x => x.CategoryTag)
            .MaximumLength(100)
            .MustNotContainHtml();
    }
}

public class ChangeUserRoleRequestValidator : AbstractValidator<ChangeUserRoleRequest>
{
    public ChangeUserRoleRequestValidator()
    {
        RuleFor(x => x.Role).IsInEnum();
    }
}