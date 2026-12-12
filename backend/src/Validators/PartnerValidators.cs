using System.Text.Json;
using FluentValidation;
using kind_closet.Models.DTOs;

namespace kind_closet.Validators;

public class CreatePartnerClientRequestValidator : AbstractValidator<CreatePartnerClientRequest>
{
    public CreatePartnerClientRequestValidator()
    {
        RuleFor(x => x.Name)
            .NotEmpty()
            .MaximumLength(200)
            .MustNotContainHtml();

        RuleFor(x => x.OwnerUserId).NotEmpty();

        RuleFor(x => x.ContactEmail)
            .EmailAddress()
            .MaximumLength(200)
            .When(x => !string.IsNullOrWhiteSpace(x.ContactEmail));
    }
}

public class PartnerExchangePointItemValidator : AbstractValidator<PartnerExchangePointItem>
{
    public PartnerExchangePointItemValidator()
    {
        RuleFor(x => x.ExternalId)
            .NotEmpty()
            .MaximumLength(150)
            .MustNotContainHtml();

        RuleFor(x => x.Title)
            .NotEmpty()
            .MaximumLength(200)
            .MustNotContainHtml();

        RuleFor(x => x.City)
            .NotEmpty()
            .MaximumLength(100)
            .MustNotContainHtml();

        RuleFor(x => x.Address)
            .NotEmpty()
            .MaximumLength(300)
            .MustNotContainHtml();

        RuleFor(x => x.Latitude).InclusiveBetween(-90, 90);
        RuleFor(x => x.Longitude).InclusiveBetween(-180, 180);

        RuleFor(x => x.WorkingHoursJson)
            .Must(BeValidJsonOrEmpty)
            .WithMessage("WorkingHoursJson должен быть валидным JSON.")
            .When(x => !string.IsNullOrWhiteSpace(x.WorkingHoursJson));

        RuleFor(x => x.ContactsJson)
            .Must(BeValidJsonOrEmpty)
            .WithMessage("ContactsJson должен быть валидным JSON.")
            .When(x => !string.IsNullOrWhiteSpace(x.ContactsJson));

        RuleFor(x => x.SupportedFormats)
            .NotNull()
            .Must(f => f.Length > 0)
            .WithMessage("Укажите хотя бы один поддерживаемый формат обмена.");

        RuleFor(x => x.Status).IsInEnum();
    }

    private static bool BeValidJsonOrEmpty(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return true;
        try
        {
            using var _ = JsonDocument.Parse(json);
            return true;
        }
        catch (JsonException)
        {
            return false;
        }
    }
}

public class PartnerBatchImportPointsRequestValidator : AbstractValidator<PartnerBatchImportPointsRequest>
{
    public PartnerBatchImportPointsRequestValidator()
    {
        RuleFor(x => x.Points)
            .NotNull()
            .NotEmpty().WithMessage("Список пунктов не может быть пустым.")
            .Must(p => p.Count <= 500).WithMessage("За один запрос можно импортировать не более 500 пунктов.");

        RuleForEach(x => x.Points).SetValidator(new PartnerExchangePointItemValidator());
    }
}