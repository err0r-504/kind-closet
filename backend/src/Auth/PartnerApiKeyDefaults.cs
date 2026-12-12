using System.Security.Claims;
using System.Text.Encodings.Web;
using kind_closet.Models.Enums;
using kind_closet.Services.Interfaces;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;

namespace kind_closet.Auth;

public static class PartnerApiKeyDefaults
{
    public const string AuthenticationScheme = "PartnerApiKey";
    public const string HeaderName = "X-Partner-Api-Key";
    public const string PartnerClientIdClaim = "partner_client_id";
}

public class PartnerApiKeyAuthenticationHandler(
    IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory logger,
    UrlEncoder encoder,
    IPartnerService partnerService)
    : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Request.Headers.TryGetValue(PartnerApiKeyDefaults.HeaderName, out var headerValues))
            return AuthenticateResult.NoResult();

        var providedKey = headerValues.FirstOrDefault();
        if (string.IsNullOrWhiteSpace(providedKey))
            return AuthenticateResult.Fail("Пустой заголовок X-Partner-Api-Key.");

        var partner = await partnerService.ValidateApiKeyAsync(providedKey, Context.RequestAborted);
        if (partner is null)
            return AuthenticateResult.Fail("Недействительный или отключённый API-ключ партнёра.");

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, partner.OwnerUserId.ToString()),
            new Claim(ClaimTypes.Name, partner.Name),
            new Claim(ClaimTypes.Role, nameof(UserRole.Partner)),
            new Claim(PartnerApiKeyDefaults.PartnerClientIdClaim, partner.PartnerClientId.ToString())
        };

        var identity = new ClaimsIdentity(claims, Scheme.Name);
        var principal = new ClaimsPrincipal(identity);
        var ticket = new AuthenticationTicket(principal, Scheme.Name);

        return AuthenticateResult.Success(ticket);
    }
}