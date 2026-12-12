using kind_closet.Models.DTOs;
using kind_closet.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace kind_closet.Controllers;

[ApiController]
[Route("api/v1/admin/partners")]
[Authorize(Roles = "Admin")]
public class AdminPartnersController(IPartnerService partnerService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<PartnerClientDto>>> GetPartners(CancellationToken ct) =>
        Ok(await partnerService.GetPartnerClientsAsync(ct));

    [HttpPost]
    public async Task<ActionResult<PartnerClientWithKeyDto>> CreatePartner(
        [FromBody] CreatePartnerClientRequest request,
        CancellationToken ct)
    {
        try
        {
            var created = await partnerService.CreatePartnerClientAsync(request, ct);
            return Ok(created);
        }
        catch (KeyNotFoundException ex) { return NotFound(ex.Message); }
        catch (ArgumentException ex) { return BadRequest(ex.Message); }
    }

    [HttpPost("{id:guid}/rotate-key")]
    public async Task<ActionResult<PartnerClientWithKeyDto>> RotateKey(
        [FromRoute] Guid id,
        CancellationToken ct)
    {
        try
        {
            var rotated = await partnerService.RotateApiKeyAsync(id, ct);
            return Ok(rotated);
        }
        catch (KeyNotFoundException ex) { return NotFound(ex.Message); }
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<ActionResult<PartnerClientDto>> UpdateStatus(
        [FromRoute] Guid id,
        [FromBody] UpdatePartnerStatusRequest request,
        CancellationToken ct)
    {
        try
        {
            var updated = await partnerService.UpdatePartnerStatusAsync(id, request.IsActive, ct);
            return Ok(updated);
        }
        catch (KeyNotFoundException ex) { return NotFound(ex.Message); }
    }
}