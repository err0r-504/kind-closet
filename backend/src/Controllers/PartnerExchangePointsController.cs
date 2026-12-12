using kind_closet.Auth;
using kind_closet.Models.DTOs;
using kind_closet.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace kind_closet.Controllers;

[ApiController]
[Route("api/v1/partner/exchange-points")]
[Authorize(AuthenticationSchemes = PartnerApiKeyDefaults.AuthenticationScheme)]
public class PartnerExchangePointsController(IPartnerService partnerService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<ExchangePointMarkerDto>>> GetMyPoints(CancellationToken ct)
    {
        var partnerId = GetPartnerClientId();
        return Ok(await partnerService.GetPartnerPointsAsync(partnerId, ct));
    }

    [HttpPost("batch")]
    public async Task<ActionResult<PartnerBatchImportResultDto>> BatchUpsertPoints(
        [FromBody] PartnerBatchImportPointsRequest request,
        CancellationToken ct)
    {
        try
        {
            var partnerId = GetPartnerClientId();
            var result = await partnerService.BatchUpsertExchangePointsAsync(partnerId, request, ct);
            return Ok(result);
        }
        catch (ArgumentException ex) { return BadRequest(ex.Message); }
        catch (UnauthorizedAccessException) { return Forbid(); }
    }

    private Guid GetPartnerClientId() =>
        Guid.Parse(User.FindFirst(PartnerApiKeyDefaults.PartnerClientIdClaim)!.Value);
}