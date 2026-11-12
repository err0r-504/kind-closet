namespace kind_closet.Services.Interfaces;

public interface IImageService
{
    Task<(string OriginalKey, string ThumbKey, long FileSize, string FileHash)> ProcessAndUploadAsync(IFormFile file, CancellationToken ct);
    Task DeleteImageAsync(string originalKey, string thumbKey, CancellationToken ct);
}