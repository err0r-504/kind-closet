using FluentValidation;
using kind_closet.Controllers;
using kind_closet.Models.DTOs;

namespace kind_closet.Validators;

public class RespondToListingRequestValidator : AbstractValidator<RespondToListingRequest>
{
    public RespondToListingRequestValidator()
    {
        RuleFor(x => x.InitialMessage)
            .MaximumLength(2000)
            .MustNotContainHtml()
            .When(x => x.InitialMessage is not null);
    }
}

public class ReviewRequestValidator : AbstractValidator<TransfersController.ReviewRequest>
{
    public ReviewRequestValidator()
    {
        RuleFor(x => x.Rating)
            .InclusiveBetween(1, 5)
            .WithMessage("Оценка должна быть от 1 до 5.");

        RuleFor(x => x.Comment)
            .MaximumLength(1000)
            .MustNotContainHtml();
    }
}

public class ExchangePointFilterQueryValidator : AbstractValidator<ExchangePointFilterQuery>
{
    public ExchangePointFilterQueryValidator()
    {
        RuleFor(x => x.City).MaximumLength(100).MustNotContainHtml().When(x => x.City is not null);
        RuleFor(x => x.ExchangeFormat).IsInEnum().When(x => x.ExchangeFormat.HasValue);
        RuleFor(x => x.Status).IsInEnum().When(x => x.Status.HasValue);
    }
}