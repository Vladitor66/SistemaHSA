
using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

using Microsoft.AspNetCore.Mvc;

using SistemaHSAApi.Business.DTOs.ActivosFijos;
using SistemaHSAApi.Business.Interfaces.ActivosFijos;

namespace SistemaHSA.Controllers.ActivosFijos;

[ApiController]
[Route("api/[controller]")]
public class HistorialActivoController : ControllerBase
{
    private readonly IHistorialActivoService _historialService;

    public HistorialActivoController(
        IHistorialActivoService historialService)
    {
        _historialService = historialService;
    }

    // ==========================================
    // 1. OBTENER TODO EL HISTORIAL
    // GET: api/HistorialActivo
    // ==========================================

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<HistorialActivoRespuestaDto>>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken)
    {
        var historial = await _historialService.ObtenerTodosAsync(
            cancellationToken);

        return Ok(historial);
    }

    // ==========================================
    // 2. BUSCAR MOVIMIENTO POR ID
    // GET: api/HistorialActivo/5
    // ==========================================

    [HttpGet("{idHistorial:int}")]
    public async Task<ActionResult<HistorialActivoRespuestaDto>>
        ObtenerPorIdAsync(
            int idHistorial,
            CancellationToken cancellationToken)
    {
        try
        {
            var historial = await _historialService.ObtenerPorIdAsync(
                idHistorial,
                cancellationToken);

            if (historial == null)
            {
                return NotFound(new
                {
                    mensaje = $"No existe el movimiento con ID {idHistorial}."
                });
            }

            return Ok(historial);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                mensaje = ex.Message
            });
        }
    }

    // ==========================================
    // 3. OBTENER HISTORIAL POR ACTIVO
    // GET: api/HistorialActivo/activo/AF-001
    // ==========================================

    [HttpGet("activo/{codigoInstitucional}")]
    public async Task<ActionResult<IReadOnlyList<HistorialActivoRespuestaDto>>>
        ObtenerPorActivoAsync(
            string codigoInstitucional,
            CancellationToken cancellationToken)
    {
        try
        {
            var historial = await _historialService.ObtenerPorActivoAsync(
                codigoInstitucional,
                cancellationToken);

            return Ok(historial);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                mensaje = ex.Message
            });
        }
    }

    // ==========================================
    // 4. OBTENER HISTORIAL POR TIPO DE MOVIMIENTO
    // GET: api/HistorialActivo/tipo-movimiento/23
    // ==========================================

    [HttpGet("tipo-movimiento/{idTipoMovimiento:int}")]
    public async Task<ActionResult<IReadOnlyList<HistorialActivoRespuestaDto>>>
        ObtenerPorTipoMovimientoAsync(
            int idTipoMovimiento,
            CancellationToken cancellationToken)
    {
        try
        {
            var historial =
                await _historialService.ObtenerPorTipoMovimientoAsync(
                    idTipoMovimiento,
                    cancellationToken);

            return Ok(historial);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                mensaje = ex.Message
            });
        }
    }

    // ==========================================
    // 5. OBTENER HISTORIAL POR PERIODO
    // GET: api/HistorialActivo/periodo
    // ==========================================

    [HttpGet("periodo")]
    public async Task<ActionResult<IReadOnlyList<HistorialActivoRespuestaDto>>>
        ObtenerPorPeriodoAsync(
            [FromQuery] DateTime fechaInicio,
            [FromQuery] DateTime fechaFin,
            CancellationToken cancellationToken)
    {
        try
        {
            var historial = await _historialService.ObtenerPorPeriodoAsync(
                fechaInicio,
                fechaFin,
                cancellationToken);

            return Ok(historial);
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
