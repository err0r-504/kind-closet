namespace kind_closet.Models.DTOs;

// Адаптировано под S3/SeaweedFS и модель ListingImage
public record UploadedMediaDto(
    string OriginalObjectKey, 
    string ThumbnailObjectKey, 
    string OriginalUrl, 
    string ThumbnailUrl, 
    long FileSize, 
    string FileHash);