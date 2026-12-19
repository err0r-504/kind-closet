namespace kind_closet.Services.Interfaces;

public interface IS3UrlHelper
{
    string? BuildPublicUrl(string? objectKey);
    string? ExtractObjectKey(string? keyOrUrl);
}