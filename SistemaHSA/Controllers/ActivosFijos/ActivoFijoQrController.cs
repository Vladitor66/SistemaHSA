
using System;
using System.Threading;
using System.Threading.Tasks;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using SistemaHSAApi.Business.DTOs.ActivosFijos;
using SistemaHSAApi.Business.Interfaces.ActivosFijos.QR;

namespace SistemaHSA.Controllers.ActivosFijos.QR;

[ApiController]
[Route("api/ActivoFijoQr")]
[Authorize]
public class ActivoFijoQrController : ControllerBase
{
    private readonly IActivoFijoQrService _activoFijoQrService;

    public ActivoFijoQrController(
        IActivoFijoQrService activoFijoQrService)
    {
        _activoFijoQrService = activoFijoQrService;
    }

    // ==========================================
    // CONSULTAR ACTIVO MEDIANTE QR
    // GET: api/ActivoFijoQr/{tokenQr}
    // ==========================================

    [HttpGet("{tokenQr}")]
    [ProducesResponseType(
        typeof(ActivoFijoRespuestaDto),
        StatusCodes.Status200OK
    )]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ActivoFijoRespuestaDto>>
        ObtenerPorTokenQrAsync(
            string tokenQr,
            CancellationToken cancellationToken)
    {
        try
        {
            var activo = await _activoFijoQrService.ObtenerPorTokenQrAsync(
                tokenQr,
                cancellationToken
            );

            if (activo == null)
            {
                return NotFound(new
                {
                    mensaje = "No se encontró ningún activo asociado al código QR."
                });
            }

            return Ok(activo);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                mensaje = ex.Message
            });
        }
    }
}
