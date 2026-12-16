
using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using SistemaHSAApi.Business.DTOs.ActivosFijos;
using SistemaHSAApi.Business.Interfaces.ActivosFijos;

namespace SistemaHSA.Controllers.ActivosFijos;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UbicacionController : ControllerBase
{
    private readonly IUbicacionService _ubicacionService;

    public UbicacionController(
        IUbicacionService ubicacionService)
    {
        _ubicacionService = ubicacionService;
    }

    // ==========================================
    // 1. OBTENER TODAS LAS UBICACIONES
    // GET: api/Ubicacion
    // ==========================================

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<UbicacionRespuestaDto>>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken)
    {
        var ubicaciones =
            await _ubicacionService.ObtenerTodosAsync(
                cancellationToken);

        return Ok(ubicaciones);
    }

    // ==========================================
    // 2. OBTENER UBICACIONES ACTIVAS
    // GET: api/Ubicacion/activas
    // ==========================================

    [HttpGet("activas")]
    public async Task<ActionResult<IReadOnlyList<UbicacionRespuestaDto>>>
        ObtenerActivosAsync(
            CancellationToken cancellationToken)
    {
        var ubicaciones =
            await _ubicacionService.ObtenerActivosAsync(
                cancellationToken);

        return Ok(ubicaciones);
    }

    // ==========================================
    // 3. BUSCAR UBICACION POR ID
    // GET: api/Ubicacion/5
    // ==========================================

    [HttpGet("{idUbicacion:int}")]
    public async Task<ActionResult<UbicacionRespuestaDto>>
        ObtenerPorIdAsync(
            int idUbicacion,
            CancellationToken cancellationToken)
    {
        var ubicacion =
            await _ubicacionService.ObtenerPorIdAsync(
                idUbicacion,
                cancellationToken);

        if (ubicacion == null)
        {
            return NotFound(new
            {
                mensaje = $"No existe la ubicacion con ID {idUbicacion}."
            });
        }

        return Ok(ubicacion);
    }

    // ==========================================
    // 4. BUSCAR UBICACION POR CODIGO
    // GET: api/Ubicacion/codigo/UB-001
    // ==========================================

    [HttpGet("codigo/{codigoUbicacion}")]
    public async Task<ActionResult<UbicacionRespuestaDto>>
        ObtenerPorCodigoAsync(
            string codigoUbicacion,
            CancellationToken cancellationToken)
    {
        try
        {
            var ubicacion =
                await _ubicacionService.ObtenerPorCodigoAsync(
                    codigoUbicacion,
                    cancellationToken);

            if (ubicacion == null)
            {
                return NotFound(new
                {
                    mensaje = $"No existe la ubicacion {codigoUbicacion}."
                });
            }

            return Ok(ubicacion);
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
    // 5. OBTENER UBICACIONES POR AREA
    // GET: api/Ubicacion/area/2
    // ==========================================

    [HttpGet("area/{idArea:int}")]
    public async Task<ActionResult<IReadOnlyList<UbicacionRespuestaDto>>>
        ObtenerPorAreaAsync(
            int idArea,
            CancellationToken cancellationToken)
    {
        try
        {
            var ubicaciones =
                await _ubicacionService.ObtenerPorAreaAsync(
                    idArea,
                    cancellationToken);

            return Ok(ubicaciones);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                mensaje = ex.Message
            });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new
            {
                mensaje = ex.Message
            });
        }
    }

    // ==========================================
    // 6. REGISTRAR NUEVA UBICACION
    // POST: api/Ubicacion
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPost]
    public async Task<ActionResult<UbicacionRespuestaDto>>
        CrearAsync(
            [FromBody] CrearUbicacionDto dto,
            CancellationToken cancellationToken)
    {
        try
        {
            var ubicacion =
                await _ubicacionService.CrearAsync(
                    dto,
                    cancellationToken);

            return StatusCode(201, ubicacion);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                mensaje = ex.Message
            });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new
            {
                mensaje = ex.Message
            });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new
            {
                mensaje = ex.Message
            });
        }
    }

    // ==========================================
    // 7. ACTUALIZAR UBICACION
    // PUT: api/Ubicacion/5
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPut("{idUbicacion:int}")]
    public async Task<ActionResult<UbicacionRespuestaDto>>
        ActualizarAsync(
            int idUbicacion,
            [FromBody] ActualizarUbicacionDto dto,
            CancellationToken cancellationToken)
    {
        try
        {
            var ubicacion =
                await _ubicacionService.ActualizarAsync(
                    idUbicacion,
                    dto,
                    cancellationToken);

            return Ok(ubicacion);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                mensaje = ex.Message
            });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new
            {
                mensaje = ex.Message
            });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new
            {
                mensaje = ex.Message
            });
        }
    }

    // ==========================================
    // 8. ACTIVAR O DESACTIVAR UBICACION
    // PATCH: api/Ubicacion/5/estado?activo=false
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPatch("{idUbicacion:int}/estado")]
    public async Task<IActionResult> CambiarEstadoAsync(
        int idUbicacion,
        [FromQuery] bool activo,
        CancellationToken cancellationToken)
    {
        try
        {
            await _ubicacionService.CambiarEstadoAsync(
                idUbicacion,
                activo,
                cancellationToken);

            return NoContent();
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new
            {
                mensaje = ex.Message
            });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                mensaje = ex.Message
            });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new
            {
                mensaje = ex.Message
            });
        }
    }
}
