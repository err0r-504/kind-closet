using kind_closet.Models.DTOs;
using kind_closet.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace kind_closet.Controllers;

[ApiController]
[Route("api/v1/media")]
[Authorize]
public class MediaController(IImageService imageService, IS3UrlHelper s3UrlHelper) : ControllerBase
{
    [HttpPost("upload")]
    [RequestSizeLimit(50_000_000)]
    public async Task<ActionResult<List<UploadedMediaDto>>> UploadImages(
        [FromForm] List<IFormFile> files,
        CancellationToken ct)
    {
        if (files is null || files.Count is < 1 or > 10)
            return BadRequest("Допускается загрузка от 1 до 10 изображений.");

        if (files.Any(f => f.Length == 0))
            return BadRequest("Один или несколько файлов пусты.");

        var result = new List<UploadedMediaDto>(files.Count);
        foreach (var file in files)
        {
            var (originalKey, thumbKey, fileSize, fileHash) =
                await imageService.ProcessAndUploadAsync(file, ct);

            result.Add(new UploadedMediaDto(
                originalKey,
                thumbKey,
                s3UrlHelper.BuildPublicUrl(originalKey)!,
                s3UrlHelper.BuildPublicUrl(thumbKey)!,
                fileSize,
                fileHash));
        }

        return Ok(result);
    }
}