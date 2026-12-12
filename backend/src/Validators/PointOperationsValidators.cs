using FluentValidation;
using kind_closet.Models.DTOs;

namespace kind_closet.Validators;

public class UpdatePointRequestValidator : AbstractValidator<UpdatePointRequest>
{
    public UpdatePointRequestValidator()
    {
        RuleFor(x => x.Title)
            .MaximumLength(200)
            .MustNotContainHtml()
            .When(x => x.Title is not null);

        RuleFor(x => x.WorkingHoursJson)
            .MaximumLength(2000)
            .When(x => x.WorkingHoursJson is not null);
    }
}

public class InventoryOperationRequestValidator : AbstractValidator<InventoryOperationRequest>
{
    public InventoryOperationRequestValidator()
    {
        RuleFor(x => x.CategoryId)
            .GreaterThan(0)
            .WithMessage("Укажите корректный идентификатор категории.");

        RuleFor(x => x.WeightKg)
            .GreaterThan(0)
            .LessThanOrEqualTo(1000)
            .WithMessage("Вес должен быть больше 0 и не превышать 1000 кг.");

        RuleFor(x => x.ItemsCount)
            .GreaterThan(0)
            .LessThanOrEqualTo(500)
            .WithMessage("Количество вещей должно быть от 1 до 500.");

        RuleFor(x => x.Comment)
            .MaximumLength(500)
            .MustNotContainHtml()
            .When(x => x.Comment is not null);
    }
}

public class AssignStaffRequestValidator : AbstractValidator<AssignStaffRequest>
{
    public AssignStaffRequestValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.Role).IsInEnum();
    }
}

public class CreateShiftRequestValidator : AbstractValidator<CreateShiftRequest>
{
    public CreateShiftRequestValidator()
    {
        RuleFor(x => x.EndsAt)
            .GreaterThan(x => x.StartsAt)
            .WithMessage("Время окончания смены должно быть позже времени начала.");

        RuleFor(x => x.Notes)
            .MaximumLength(500)
            .MustNotContainHtml()
            .When(x => x.Notes is not null);
    }
}

public class UpdateShiftStatusRequestValidator : AbstractValidator<UpdateShiftStatusRequest>
{
    public UpdateShiftStatusRequestValidator()
    {
        RuleFor(x => x.Status).IsInEnum();
    }
}