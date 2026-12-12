using System.Security.Claims;
using System.Text.Encodings.Web;
using kind_closet.Auth;
using kind_closet.Models.DTOs;
using kind_closet.Models.Enums;
using kind_closet.Services.Interfaces;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;

namespace kind_closet.Tests.Auth;

public class PartnerApiKeyAuthenticationHandlerTests
{
    private static async Task<PartnerApiKeyAuthenticationHandler> CreateHandlerAsync(
        IPartnerService partnerService,
        HttpContext httpContext)
    {
        var optionsMonitor = new Mock<IOptionsMonitor<AuthenticationSchemeOptions>>();
        optionsMonitor
            .Setup(m => m.Get(PartnerApiKeyDefaults.AuthenticationScheme))
            .Returns(new AuthenticationSchemeOptions());

        var handler = new PartnerApiKeyAuthenticationHandler(
            optionsMonitor.Object,
            NullLoggerFactory.Instance,
            UrlEncoder.Default,
            partnerService);

        await handler.InitializeAsync(
            new AuthenticationScheme(
                PartnerApiKeyDefaults.AuthenticationScheme,
                null,
                typeof(PartnerApiKeyAuthenticationHandler)),
            httpContext);

        return handler;
    }

    [Fact]
    public async Task Authenticate_MissingHeader_ReturnsNoResult()
    {
        var serviceMock = new Mock<IPartnerService>();
        var context = new DefaultHttpContext();
        var handler = await CreateHandlerAsync(serviceMock.Object, context);

        var result = await handler.AuthenticateAsync();

        Assert.True(result.None);
    }

    [Fact]
    public async Task Authenticate_InvalidKey_ReturnsFail()
    {
        var serviceMock = new Mock<IPartnerService>();
        serviceMock
            .Setup(s => s.ValidateApiKeyAsync("wrong-key", It.IsAny<CancellationToken>()))
            .ReturnsAsync((PartnerIdentity?)null);

        var context = new DefaultHttpContext();
        context.Request.Headers[PartnerApiKeyDefaults.HeaderName] = "wrong-key";

        var handler = await CreateHandlerAsync(serviceMock.Object, context);
        var result = await handler.AuthenticateAsync();

        Assert.False(result.Succeeded);
        Assert.NotNull(result.Failure);
    }

    [Fact]
    public async Task Authenticate_ValidKey_ReturnsSuccessWithPartnerClaims()
    {
        var partnerId = Guid.NewGuid();
        var ownerId = Guid.NewGuid();

        var serviceMock = new Mock<IPartnerService>();
        serviceMock
            .Setup(s => s.ValidateApiKeyAsync("kc_partner_valid", It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PartnerIdentity(partnerId, ownerId, "ЭкоПартнёр"));

        var context = new DefaultHttpContext();
        context.Request.Headers[PartnerApiKeyDefaults.HeaderName] = "kc_partner_valid";

        var handler = await CreateHandlerAsync(serviceMock.Object, context);
        var result = await handler.AuthenticateAsync();

        Assert.True(result.Succeeded);
        Assert.Equal(ownerId.ToString(), result.Principal!.FindFirstValue(ClaimTypes.NameIdentifier));
        Assert.Equal(nameof(UserRole.Partner), result.Principal!.FindFirstValue(ClaimTypes.Role));
        Assert.Equal(partnerId.ToString(), result.Principal!.FindFirstValue(PartnerApiKeyDefaults.PartnerClientIdClaim));
    }
}