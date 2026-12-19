using FluentValidation;
using kind_closet.Models.DTOs;
using kind_closet.Models.Enums;

namespace kind_closet.Validators;

public class CreateListingRequestValidator : AbstractValidator<CreateListingRequest>
{
    private static readonly int[] AllowedExpireDays = [1, 2, 14, 90];

    public CreateListingRequestValidator()
    {
        RuleFor(x => x.CategoryId).GreaterThan(0);

        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("Название объявления обязательно.")
            .Length(3, 150)
            .MustNotContainHtml();

        RuleFor(x => x.Description)
            .NotEmpty().WithMessage("Описание обязательно.")
            .Length(10, 4000)
            .MustNotContainHtml();

        RuleFor(x => x.PostType).IsInEnum();
        RuleFor(x => x.Condition).IsInEnum();
        RuleFor(x => x.ExchangeFormat).IsInEnum();

        RuleFor(x => x.Dimensions)
            .MaximumLength(100)
            .MustNotContainHtml()
            .When(x => x.Dimensions is not null);

        RuleFor(x => x.PointsPrice)
            .GreaterThan(0).WithMessage("Для обмена за баллы укажите цену больше 0.")
            .LessThanOrEqualTo(10000)
            .When(x => x.ExchangeFormat == ExchangeFormat.Points);

        RuleFor(x => x.PointsPrice)
            .Equal(0).WithMessage("Для бесплатного или благотворительного обмена цена в баллах должна быть 0.")
            .When(x => x.ExchangeFormat != ExchangeFormat.Points);

        RuleFor(x => x.City)
            .NotEmpty()
            .Length(2, 100)
            .MustNotContainHtml();

        RuleFor(x => x.Address)
            .MaximumLength(300)
            .MustNotContainHtml()
            .When(x => x.Address is not null);

        RuleFor(x => x.Latitude)
            .InclusiveBetween(-90, 90)
            .When(x => x.Latitude.HasValue);

        RuleFor(x => x.Longitude)
            .InclusiveBetween(-180, 180)
            .When(x => x.Longitude.HasValue);

        RuleFor(x => x.ExpireDays)
            .Must(d => AllowedExpireDays.Contains(d))
            .WithMessage("Допустимые сроки размещения: 1, 2, 14 или 90 дней.");
    }
}

public class UpdateListingRequestValidator : AbstractValidator<UpdateListingRequest>
{
    public UpdateListingRequestValidator()
    {
        RuleFor(x => x.Title).Length(3, 150).MustNotContainHtml().When(x => x.Title is not null);
        RuleFor(x => x.Description).Length(10, 4000).MustNotContainHtml().When(x => x.Description is not null);
        RuleFor(x => x.Condition).IsInEnum().When(x => x.Condition.HasValue);
        RuleFor(x => x.Dimensions).MaximumLength(100).MustNotContainHtml().When(x => x.Dimensions is not null);
        RuleFor(x => x.PointsPrice).InclusiveBetween(0, 10000).When(x => x.PointsPrice.HasValue);
        RuleFor(x => x.City).Length(2, 100).MustNotContainHtml().When(x => x.City is not null);
        RuleFor(x => x.Address).MaximumLength(300).MustNotContainHtml().When(x => x.Address is not null);
        RuleFor(x => x.Latitude).InclusiveBetween(-90, 90).When(x => x.Latitude.HasValue);
        RuleFor(x => x.Longitude).InclusiveBetween(-180, 180).When(x => x.Longitude.HasValue);
    }
}

public class ListingFilterQueryValidator : AbstractValidator<ListingFilterQuery>
{
    public ListingFilterQueryValidator()
    {
        RuleFor(x => x.SearchQuery).MaximumLength(200).MustNotContainHtml().When(x => x.SearchQuery is not null);
        RuleFor(x => x.City).MaximumLength(100).MustNotContainHtml().When(x => x.City is not null);
        RuleForEach(x => x.PostType!).IsInEnum().When(x => x.PostType is not null);
        RuleForEach(x => x.ExchangeFormat!).IsInEnum().When(x => x.ExchangeFormat is not null);
        RuleForEach(x => x.Condition!).IsInEnum().When(x => x.Condition is not null);
        RuleFor(x => x.MinPrice).GreaterThanOrEqualTo(0).When(x => x.MinPrice.HasValue);
        RuleFor(x => x.MaxPrice).GreaterThanOrEqualTo(0).When(x => x.MaxPrice.HasValue);
        RuleFor(x => x.MaxPrice)
            .GreaterThanOrEqualTo(x => x.MinPrice!.Value)
            .WithMessage("Максимальная цена не может быть меньше минимальной.")
            .When(x => x.MinPrice.HasValue && x.MaxPrice.HasValue);
        RuleFor(x => x.Page).GreaterThanOrEqualTo(1);
        RuleFor(x => x.PageSize).InclusiveBetween(1, 100);
    }
}

public class ReportRequestValidator : AbstractValidator<ReportRequest>
{
    public ReportRequestValidator()
    {
        RuleFor(x => x.Reason)
            .NotEmpty().WithMessage("Укажите причину жалобы.")
            .Length(5, 1000)
            .MustNotContainHtml();
    }
}