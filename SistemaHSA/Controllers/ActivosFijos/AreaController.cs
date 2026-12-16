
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
public class AreaController : ControllerBase
{
    private readonly IAreaService _areaService;

    public AreaController(IAreaService areaService)
    {
        _areaService = areaService;
    }

    // ==========================================
    // 1. OBTENER TODAS LAS AREAS
    // GET: api/Area
    // ==========================================

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AreaRespuestaDto>>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken)
    {
        var areas = await _areaService.ObtenerTodosAsync(
            cancellationToken);

        return Ok(areas);
    }

    // ==========================================
    // 2. OBTENER SOLAMENTE AREAS ACTIVAS
    // GET: api/Area/activas
    // ==========================================

    [HttpGet("activas")]
    public async Task<ActionResult<IReadOnlyList<AreaRespuestaDto>>>
        ObtenerActivosAsync(
            CancellationToken cancellationToken)
    {
        var areas = await _areaService.ObtenerActivosAsync(
            cancellationToken);

        return Ok(areas);
    }

    // ==========================================
    // 3. BUSCAR AREA POR ID
    // GET: api/Area/5
    // ==========================================

    [HttpGet("{idArea:int}")]
    public async Task<ActionResult<AreaRespuestaDto>>
        ObtenerPorIdAsync(
            int idArea,
            CancellationToken cancellationToken)
    {
        var area = await _areaService.ObtenerPorIdAsync(
            idArea,
            cancellationToken);

        if (area == null)
        {
            return NotFound(new
            {
                mensaje = $"No existe el area con ID {idArea}."
            });
        }

        return Ok(area);
    }

    // ==========================================
    // 4. OBTENER AREAS POR SERVICIO
    // GET: api/Area/servicio/2
    // ==========================================

    [HttpGet("servicio/{idServicio:int}")]
    public async Task<ActionResult<IReadOnlyList<AreaRespuestaDto>>>
        ObtenerPorServicioAsync(
            int idServicio,
            CancellationToken cancellationToken)
    {
        try
        {
            var areas = await _areaService.ObtenerPorServicioAsync(
                idServicio,
                cancellationToken);

            return Ok(areas);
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
    // 5. REGISTRAR NUEVA AREA
    // POST: api/Area
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPost]
    public async Task<ActionResult<AreaRespuestaDto>>
        CrearAsync(
            [FromBody] CrearAreaDto dto,
            CancellationToken cancellationToken)
    {
        try
        {
            var area = await _areaService.CrearAsync(
                dto,
                cancellationToken);

            return StatusCode(201, area);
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
    // 6. ACTUALIZAR AREA
    // PUT: api/Area/5
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPut("{idArea:int}")]
    public async Task<ActionResult<AreaRespuestaDto>>
        ActualizarAsync(
            int idArea,
            [FromBody] ActualizarAreaDto dto,
            CancellationToken cancellationToken)
    {
        try
        {
            var area = await _areaService.ActualizarAsync(
                idArea,
                dto,
                cancellationToken);

            return Ok(area);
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
    // 7. ACTIVAR O DESACTIVAR AREA
    // PATCH: api/Area/5/estado?activo=false
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPatch("{idArea:int}/estado")]
    public async Task<IActionResult> CambiarEstadoAsync(
        int idArea,
        [FromQuery] bool activo,
        CancellationToken cancellationToken)
    {
        try
        {
            await _areaService.CambiarEstadoAsync(
                idArea,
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
