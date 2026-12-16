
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

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ActivoFijoController : ControllerBase
{
    private readonly IActivoFijoService _activoFijoService;

    public ActivoFijoController(
        IActivoFijoService activoFijoService)
    {
        _activoFijoService = activoFijoService;
    }

    // ==========================================
    // 1. OBTENER TODOS LOS ACTIVOS
    // GET: api/ActivoFijo
    // ==========================================

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ActivoFijoRespuestaDto>>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken)
    {
        var activos = await _activoFijoService.ObtenerTodosAsync(
            cancellationToken);

        return Ok(activos);
    }

    // ==========================================
    // 2. BUSCAR ACTIVO POR CODIGO
    // GET: api/ActivoFijo/AF-001
    // ==========================================

    [HttpGet("{codigoInstitucional}")]
    public async Task<ActionResult<ActivoFijoRespuestaDto>>
        ObtenerPorCodigoAsync(
            string codigoInstitucional,
            CancellationToken cancellationToken)
    {
        try
        {
            var activo =
                await _activoFijoService.ObtenerPorCodigoAsync(
                    codigoInstitucional,
                    cancellationToken);

            if (activo == null)
            {
                return NotFound(new
                {
                    mensaje = $"No existe el activo {codigoInstitucional}."
                });
            }

            return Ok(activo);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensaje = ex.Message });
        }
    }

    // ==========================================
    // 3. REGISTRAR NUEVO ACTIVO
    // POST: api/ActivoFijo
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPost]
    public async Task<ActionResult<ActivoFijoRespuestaDto>>
        CrearAsync(
            [FromBody] CrearActivoFijoDto dto,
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
            var activo = await _activoFijoService.CrearAsync(
                dto,
                idUsuario,
                cancellationToken);

            return StatusCode(201, activo);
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
    // 4. ACTUALIZAR ACTIVO
    // PUT: api/ActivoFijo/AF-001
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPut("{codigoInstitucional}")]
    public async Task<ActionResult<ActivoFijoRespuestaDto>>
        ActualizarAsync(
            string codigoInstitucional,
            [FromBody] ActualizarActivoFijoDto dto,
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
            var activo = await _activoFijoService.ActualizarAsync(
                codigoInstitucional,
                dto,
                idUsuario,
                cancellationToken);

            return Ok(activo);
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
    // 5. DAR DE BAJA UN ACTIVO
    // POST: api/ActivoFijo/AF-001/baja
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPost("{codigoInstitucional}/baja")]
    public async Task<ActionResult<ActivoFijoRespuestaDto>>
        DarDeBajaAsync(
            string codigoInstitucional,
            [FromBody] RegistrarBajaActivoDto dto,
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
            var activo = await _activoFijoService.DarDeBajaAsync(
                codigoInstitucional,
                dto,
                idUsuario,
                cancellationToken);

            return Ok(activo);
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
    // 6. OBTENER USUARIO AUTENTICADO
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
