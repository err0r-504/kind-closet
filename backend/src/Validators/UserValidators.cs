using FluentValidation;
using kind_closet.Models.DTOs;

namespace kind_closet.Validators;

public class UpdateProfileRequestValidator : AbstractValidator<UpdateProfileRequest>
{
    public UpdateProfileRequestValidator()
    {
        RuleFor(x => x.Name)
            .Length(2, 100)
            .MustNotContainHtml()
            .When(x => x.Name is not null);

        RuleFor(x => x.City)
            .Length(2, 100)
            .MustNotContainHtml()
            .When(x => x.City is not null);

        RuleFor(x => x.AvatarObjectKey)
            .MaximumLength(1000)
            .MustNotContainHtml()
            .When(x => x.AvatarObjectKey is not null);
    }
}