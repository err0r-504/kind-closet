using kind_closet.Data;
using kind_closet.Models.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Controllers;



[ApiController]
[Route("api/v1/media")]
[Authorize]
public class MediaController : ControllerBase
{
    [HttpPost("upload")]
    [RequestSizeLimit(50_000_000)]
    public ActionResult<List<UploadedMediaDto>> UploadImages([FromForm] List<IFormFile> files)
    {
        if (files.Count is < 1 or > 10) return BadRequest("Допускается загрузка до 10 изображений.");

        var result = new List<UploadedMediaDto>();
        foreach (var file in files)
        {
            var imageId = Guid.NewGuid();
            var originalKey = $"listings/originals/{imageId}.webp";
            var thumbKey = $"listings/thumbs/{imageId}_thumb.webp";

            // Заполняем все 6 полей, требуемых новым DTO
            result.Add(new UploadedMediaDto(
                originalKey, 
                thumbKey, 
                $"/media/{originalKey}", 
                $"/media/{thumbKey}", 
                file.Length, 
                "mocked-sha256-hash" 
            ));
        }
        return Ok(result);
    }
}