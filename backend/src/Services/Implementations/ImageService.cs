using Amazon.S3;
using Amazon.S3.Model;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Processing;
using System.Security.Cryptography;
using kind_closet.Services.Interfaces;

namespace kind_closet.Services.Implementations;

public class ImageService(IAmazonS3 s3Client, IConfiguration config) : IImageService
{
    private readonly string _bucketName = config["S3Storage:BucketName"] ?? "kind-closet-images";

    public async Task<(string OriginalKey, string ThumbKey, long FileSize, string FileHash)> ProcessAndUploadAsync(IFormFile file, CancellationToken ct)
    {
        var imageId = Guid.NewGuid();
        var originalKey = $"listings/originals/{imageId}.webp";
        var thumbKey = $"listings/thumbs/{imageId}_thumb.webp";

        using var memoryStream = new MemoryStream();
        await file.CopyToAsync(memoryStream, ct);
        memoryStream.Position = 0;

        // Вычисляем SHA256 хэш файла
        using var sha256 = SHA256.Create();
        var hashBytes = await sha256.ComputeHashAsync(memoryStream, ct);
        var fileHash = BitConverter.ToString(hashBytes).Replace("-", "").ToLowerInvariant();
        memoryStream.Position = 0;

        // Загрузка оригинала (конвертируем в WebP для оптимизации)
        using var originalImage = await Image.LoadAsync(memoryStream, ct);
        using var originalStream = new MemoryStream();
        await originalImage.SaveAsWebpAsync(originalStream, ct);
        await UploadToS3Async(originalStream, originalKey, ct);

        // Создание и загрузка превью (например, 500x500)
        using var thumbStream = new MemoryStream();
        originalImage.Mutate(x => x.Resize(new ResizeOptions
        {
            Size = new Size(500, 500),
            Mode = ResizeMode.Max
        }));
        await originalImage.SaveAsWebpAsync(thumbStream, ct);
        await UploadToS3Async(thumbStream, thumbKey, ct);

        return (originalKey, thumbKey, file.Length, fileHash);
    }

    public async Task DeleteImageAsync(string originalKey, string thumbKey, CancellationToken ct)
    {
        await s3Client.DeleteObjectAsync(_bucketName, originalKey, ct);
        await s3Client.DeleteObjectAsync(_bucketName, thumbKey, ct);
    }

    private async Task UploadToS3Async(MemoryStream stream, string key, CancellationToken ct)
    {
        stream.Position = 0;
        var request = new PutObjectRequest
        {
            BucketName = _bucketName,
            Key = key,
            InputStream = stream,
            ContentType = "image/webp"
        };
        await s3Client.PutObjectAsync(request, ct);
    }
}