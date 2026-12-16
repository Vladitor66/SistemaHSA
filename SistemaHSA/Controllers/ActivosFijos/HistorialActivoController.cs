
using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using SistemaHSAApi.Business.DTOs.ActivosFijos;
using SistemaHSAApi.Business.Interfaces.ActivosFijos;

namespace SistemaHSA.Controllers.ActivosFijos;

[Authorize]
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
            var historial =
                await _historialService.ObtenerPorIdAsync(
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
            return BadRequest(new { mensaje = ex.Message });
        }
    }

    // ==========================================
    // 3. HISTORIAL POR ACTIVO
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
            var historial =
                await _historialService.ObtenerPorActivoAsync(
                    codigoInstitucional,
                    cancellationToken);

            return Ok(historial);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensaje = ex.Message });
        }
    }

    // ==========================================
    // 4. HISTORIAL POR TIPO DE MOVIMIENTO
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
            return BadRequest(new { mensaje = ex.Message });
        }
    }

    // ==========================================
    // 5. HISTORIAL POR PERIODO
    // GET: api/HistorialActivo/periodo
    // ==========================================

    [HttpGet("periodo")]
    public async Task<ActionResult<IReadOnlyList<HistorialActivoRespuestaDto>>>
        ObtenerPorPeriodoAsync(
            [FromQuery] DateTime? fechaInicio,
            [FromQuery] DateTime? fechaFin,
            CancellationToken cancellationToken)
    {
        if (!fechaInicio.HasValue || !fechaFin.HasValue)
        {
            return BadRequest(new
            {
                mensaje = "Las fechas de inicio y fin son obligatorias."
            });
        }

        try
        {
            var historial =
                await _historialService.ObtenerPorPeriodoAsync(
                    fechaInicio.Value,
                    fechaFin.Value,
                    cancellationToken);

            return Ok(historial);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensaje = ex.Message });
        }
    }

    // ==========================================
    // 6. REGISTRAR E INICIAR MANTENIMIENTO
    // POST: api/HistorialActivo/mantenimiento
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPost("mantenimiento")]
    public async Task<ActionResult<HistorialActivoRespuestaDto>>
        RegistrarMantenimientoAsync(
            [FromBody] RegistrarMantenimientoDto dto,
            CancellationToken cancellationToken)
    {
        if (!TryObtenerIdUsuario(out int idUsuario))
        {
            return Unauthorized(new
            {
                mensaje = "No se pudo identificar al usuario autenticado."
            });
        }

        try
        {
            var resultado =
                await _historialService.RegistrarMantenimientoAsync(
                    dto,
                    idUsuario,
                    cancellationToken);

            return StatusCode(201, resultado);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensaje = ex.Message });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { mensaje = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { mensaje = ex.Message });
        }
    }

    // ==========================================
    // 7. FINALIZAR MANTENIMIENTO
    // POST:
    // api/HistorialActivo/activo/AF-001/mantenimiento/finalizar
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPost("activo/{codigoInstitucional}/mantenimiento/finalizar")]
    public async Task<ActionResult<HistorialActivoRespuestaDto>>
        FinalizarMantenimientoAsync(
            string codigoInstitucional,
            [FromBody] FinalizarMantenimientoDto dto,
            CancellationToken cancellationToken)
    {
        if (!TryObtenerIdUsuario(out int idUsuario))
        {
            return Unauthorized(new
            {
                mensaje = "No se pudo identificar al usuario autenticado."
            });
        }

        try
        {
            var resultado =
                await _historialService.FinalizarMantenimientoAsync(
                    codigoInstitucional,
                    dto,
                    idUsuario,
                    cancellationToken);

            return Ok(resultado);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensaje = ex.Message });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { mensaje = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { mensaje = ex.Message });
        }
    }

    // ==========================================
    // 8. TRASLADAR UN ACTIVO
    // POST:
    // api/HistorialActivo/activo/AF-001/traslado
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPost("activo/{codigoInstitucional}/traslado")]
    public async Task<ActionResult<HistorialActivoRespuestaDto>>
        TrasladarActivoAsync(
            string codigoInstitucional,
            [FromBody] TrasladarActivoDto dto,
            CancellationToken cancellationToken)
    {
        if (!TryObtenerIdUsuario(out int idUsuario))
        {
            return Unauthorized(new
            {
                mensaje = "No se pudo identificar al usuario autenticado."
            });
        }

        try
        {
            var resultado =
                await _historialService.TrasladarActivoAsync(
                    codigoInstitucional,
                    dto,
                    idUsuario,
                    cancellationToken);

            return StatusCode(201, resultado);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensaje = ex.Message });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { mensaje = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { mensaje = ex.Message });
        }
    }

    // ==========================================
    // 9. OBTENER USUARIO AUTENTICADO
    // ==========================================

    private bool TryObtenerIdUsuario(out int idUsuario)
    {
        string? identificador =
            User.FindFirstValue(ClaimTypes.NameIdentifier);

        return int.TryParse(
            identificador,
            out idUsuario
        ) && idUsuario > 0;
    }
}
