using System.Text.Json;
using System.Text.Json.Serialization;
using kind_closet.Services.Interfaces;

namespace kind_closet.Services.Implementations;

public class VkOAuthService(HttpClient httpClient, IConfiguration config) : IVkOAuthService
{
    private const string TokenEndpoint = "https://id.vk.com/oauth2/auth";
    private const string UserInfoEndpoint = "https://id.vk.com/oauth2/user_info";

    public async Task<VkUserInfo> ExchangeCodeAsync(
        string code,
        string redirectUri,
        string? codeVerifier,
        string? deviceId,
        CancellationToken ct = default)
    {
        var clientId = config["OAuth:Vk:ClientId"];
        if (string.IsNullOrWhiteSpace(clientId))
            throw new InvalidOperationException("VK OAuth не настроен (отсутствует OAuth:Vk:ClientId).");

        var formFields = new Dictionary<string, string>
        {
            ["grant_type"] = "authorization_code",
            ["client_id"] = clientId,
            ["code"] = code,
            ["redirect_uri"] = redirectUri
        };

        if (!string.IsNullOrWhiteSpace(codeVerifier))
            formFields["code_verifier"] = codeVerifier;

        if (!string.IsNullOrWhiteSpace(deviceId))
            formFields["device_id"] = deviceId;

        var clientSecret = config["OAuth:Vk:ClientSecret"];
        if (!string.IsNullOrWhiteSpace(clientSecret))
            formFields["client_secret"] = clientSecret;

        using var tokenResponse = await httpClient.PostAsync(
            TokenEndpoint, new FormUrlEncodedContent(formFields), ct);

        var tokenJson = await tokenResponse.Content.ReadAsStringAsync(ct);
        if (!tokenResponse.IsSuccessStatusCode)
            throw new UnauthorizedAccessException($"Ошибка обмена кода VK ID: {tokenJson}");

        var tokenData = JsonSerializer.Deserialize<VkTokenResponse>(tokenJson);
        if (tokenData is null || string.IsNullOrWhiteSpace(tokenData.AccessToken))
            throw new UnauthorizedAccessException(tokenData?.ErrorDescription ?? "VK ID не вернул access_token.");

        using var profileResponse = await httpClient.PostAsync(
            UserInfoEndpoint,
            new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["client_id"] = clientId,
                ["access_token"] = tokenData.AccessToken
            }),
            ct);

        var profileJson = await profileResponse.Content.ReadAsStringAsync(ct);
        if (!profileResponse.IsSuccessStatusCode)
            throw new UnauthorizedAccessException($"Ошибка получения профиля VK ID: {profileJson}");

        var userWrapper = JsonSerializer.Deserialize<VkUserInfoWrapper>(profileJson);
        var profile = userWrapper?.User;

        var vkUserId = profile?.UserId ?? tokenData.UserId?.ToString();
        if (string.IsNullOrWhiteSpace(vkUserId))
            throw new UnauthorizedAccessException("VK ID не вернул идентификатор пользователя.");

        var fullName = string.Join(' ',
            new[] { profile?.FirstName, profile?.LastName }.Where(s => !string.IsNullOrWhiteSpace(s)));

        if (string.IsNullOrWhiteSpace(fullName))
            fullName = $"Пользователь VK #{vkUserId}";

        var email = !string.IsNullOrWhiteSpace(profile?.Email)
            ? profile.Email.Trim().ToLowerInvariant()
            : null;

        return new VkUserInfo(vkUserId, fullName, email, profile?.Avatar);
    }

    private sealed class VkTokenResponse
    {
        [JsonPropertyName("access_token")] public string? AccessToken { get; set; }
        [JsonPropertyName("user_id")] public long? UserId { get; set; }
        [JsonPropertyName("error_description")] public string? ErrorDescription { get; set; }
    }

    private sealed class VkUserInfoWrapper
    {
        [JsonPropertyName("user")] public VkProfileData? User { get; set; }
    }

    private sealed class VkProfileData
    {
        [JsonPropertyName("user_id")] public string? UserId { get; set; }
        [JsonPropertyName("first_name")] public string? FirstName { get; set; }
        [JsonPropertyName("last_name")] public string? LastName { get; set; }
        [JsonPropertyName("email")] public string? Email { get; set; }
        [JsonPropertyName("avatar")] public string? Avatar { get; set; }
    }
}