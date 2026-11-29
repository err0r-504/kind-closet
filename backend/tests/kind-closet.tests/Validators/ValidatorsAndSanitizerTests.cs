using FluentValidation.TestHelper;
using kind_closet.Models.DTOs;
using kind_closet.Models.Enums;
using kind_closet.Services.Implementations;
using kind_closet.Validators;

namespace kind_closet.Tests.Validators;

public class ValidatorsAndSanitizerTests
{
    [Fact]
    public void InputSanitizer_StripsScriptTagsAndEventHandlers()
    {
        var sanitizer = new InputSanitizer();

        Assert.True(sanitizer.ContainsDangerousHtml("<script>alert('xss')</script>Куртка"));
        Assert.True(sanitizer.ContainsDangerousHtml("<img src=x onerror=alert(1)>"));
        Assert.Equal("Куртка", sanitizer.SanitizePlainText("<script>alert('xss')</script><b>Куртка</b>"));
    }

    [Fact]
    public void RegisterValidator_RejectsWeakPasswordAndXssInName()
    {
        var validator = new RegisterRequestValidator();
        var dto = new RegisterRequest("bad-email", "123", "<script>alert(1)</script>", "Москва");

        var result = validator.TestValidate(dto);

        result.ShouldHaveValidationErrorFor(x => x.EmailOrPhone);
        result.ShouldHaveValidationErrorFor(x => x.Password);
        result.ShouldHaveValidationErrorFor(x => x.Name);
        result.ShouldNotHaveValidationErrorFor(x => x.City);
    }

    [Fact]
    public void CreateListingValidator_EnforcesPointsPriceAndExpireDays()
    {
        var validator = new CreateListingRequestValidator();
        var invalidDto = new CreateListingRequest(
            CategoryId: 1,
            ExchangePointId: null,
            Title: "Зимняя куртка",
            Description: "Хорошее состояние, почти не носилась",
            PostType: PostType.Give,
            Condition: ItemCondition.Good,
            Dimensions: "L",
            ExchangeFormat: ExchangeFormat.Points,
            PointsPrice: 0, // ошибка: для Points должно быть > 0
            City: "Москва",
            Address: null,
            Latitude: null,
            Longitude: null,
            ExpireDays: 30); // ошибка: разрешены 1, 2, 14, 90

        var result = validator.TestValidate(invalidDto);

        result.ShouldHaveValidationErrorFor(x => x.PointsPrice);
        result.ShouldHaveValidationErrorFor(x => x.ExpireDays);
    }

    [Fact]
    public void CreateListingValidator_RejectsHtmlInDescription()
    {
        var validator = new CreateListingRequestValidator();
        var xssDto = new CreateListingRequest(
            1, null, "Пальто", "<iframe src='evil'></iframe>Описание вещи",
            PostType.Give, ItemCondition.Excellent, null,
            ExchangeFormat.Free, 0, "Москва", null, null, null, 14);

        var result = validator.TestValidate(xssDto);

        result.ShouldHaveValidationErrorFor(x => x.Description);
    }
}