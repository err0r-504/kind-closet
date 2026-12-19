using kind_closet.Services.Interfaces;

namespace kind_closet.Services.Implementations;

public sealed class S3UrlHelper : IS3UrlHelper
{
    private readonly string _publicBaseUrl;
    private readonly string? _internalBaseUrl;

    public S3UrlHelper(IConfiguration config)
    {
        var bucket = (config["S3Storage:BucketName"] ?? "kind-closet-images").Trim('/');
        var publicUrl = (config["S3Storage:PublicUrl"] ?? config["S3Storage:ServiceURL"] ?? string.Empty).TrimEnd('/');
        var serviceUrl = (config["S3Storage:ServiceURL"] ?? string.Empty).TrimEnd('/');

        _publicBaseUrl = string.IsNullOrEmpty(publicUrl) ? string.Empty : $"{publicUrl}/{bucket}";
        _internalBaseUrl = string.IsNullOrEmpty(serviceUrl) ? null : $"{serviceUrl}/{bucket}";
    }

    public string? BuildPublicUrl(string? objectKey)
    {
        if (string.IsNullOrWhiteSpace(objectKey))
            return null;

        var trimmed = objectKey.Trim();
        if (trimmed.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
            trimmed.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
        {
            return trimmed;
        }

        return string.IsNullOrEmpty(_publicBaseUrl)
            ? trimmed
            : $"{_publicBaseUrl}/{trimmed.TrimStart('/')}";
    }

    public string? ExtractObjectKey(string? keyOrUrl)
    {
        if (string.IsNullOrWhiteSpace(keyOrUrl))
            return null;

        var trimmed = keyOrUrl.Trim();

        if (!string.IsNullOrEmpty(_publicBaseUrl))
        {
            var publicPrefix = _publicBaseUrl + "/";
            if (trimmed.StartsWith(publicPrefix, StringComparison.OrdinalIgnoreCase))
                return trimmed[publicPrefix.Length..];
        }

        if (!string.IsNullOrEmpty(_internalBaseUrl))
        {
            var internalPrefix = _internalBaseUrl + "/";
            if (trimmed.StartsWith(internalPrefix, StringComparison.OrdinalIgnoreCase))
                return trimmed[internalPrefix.Length..];
        }

        return trimmed.TrimStart('/');
    }
}