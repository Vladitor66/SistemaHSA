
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
public class AsignacionActivoController : ControllerBase
{
    private readonly IAsignacionActivoService _asignacionService;

    public AsignacionActivoController(
        IAsignacionActivoService asignacionService)
    {
        _asignacionService = asignacionService;
    }

    // ==========================================
    // 1. OBTENER TODAS LAS ASIGNACIONES
    // GET: api/AsignacionActivo
    // ==========================================

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AsignacionActivoRespuestaDto>>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken)
    {
        var asignaciones =
            await _asignacionService.ObtenerTodosAsync(
                cancellationToken
            );

        return Ok(asignaciones);
    }

    // ==========================================
    // 2. BUSCAR ASIGNACION POR ID
    // GET: api/AsignacionActivo/5
    // ==========================================

    [HttpGet(
        "{idAsignacion:int}",
        Name = "ObtenerAsignacionPorId"
    )]
    public async Task<ActionResult<AsignacionActivoRespuestaDto>>
        ObtenerPorIdAsync(
            int idAsignacion,
            CancellationToken cancellationToken)
    {
        var asignacion =
            await _asignacionService.ObtenerPorIdAsync(
                idAsignacion,
                cancellationToken
            );

        if (asignacion == null)
        {
            return NotFound(new
            {
                mensaje = $"No existe la asignacion con ID {idAsignacion}."
            });
        }

        return Ok(asignacion);
    }

    // ==========================================
    // 3. BUSCAR POR NUMERO DE ASIGNACION
    // GET: api/AsignacionActivo/numero/ASG-001
    // ==========================================

    [HttpGet("numero/{numeroAsignacion}")]
    public async Task<ActionResult<AsignacionActivoRespuestaDto>>
        ObtenerPorNumeroAsync(
            string numeroAsignacion,
            CancellationToken cancellationToken)
    {
        try
        {
            var asignacion =
                await _asignacionService.ObtenerPorNumeroAsync(
                    numeroAsignacion,
                    cancellationToken
                );

            if (asignacion == null)
            {
                return NotFound(new
                {
                    mensaje = $"No existe la asignacion {numeroAsignacion}."
                });
            }

            return Ok(asignacion);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensaje = ex.Message });
        }
    }

    // ==========================================
    // 4. OBTENER ASIGNACIONES POR TRABAJADOR
    // GET: api/AsignacionActivo/personal/5
    // ==========================================

    [HttpGet("personal/{idPersonal:int}")]
    public async Task<ActionResult<IReadOnlyList<AsignacionActivoRespuestaDto>>>
        ObtenerPorPersonalAsync(
            int idPersonal,
            CancellationToken cancellationToken)
    {
        try
        {
            var asignaciones =
                await _asignacionService.ObtenerPorPersonalAsync(
                    idPersonal,
                    cancellationToken
                );

            return Ok(asignaciones);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensaje = ex.Message });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { mensaje = ex.Message });
        }
    }

    // ==========================================
    // 5. REGISTRAR ASIGNACION CON SUS BIENES
    // POST: api/AsignacionActivo
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPost]
    public async Task<ActionResult<AsignacionActivoRespuestaDto>>
        CrearAsync(
            [FromBody] CrearAsignacionActivoDto dto,
            CancellationToken cancellationToken)
    {
        int? idUsuario = ObtenerIdUsuarioActual();

        if (!idUsuario.HasValue)
        {
            return Unauthorized(new
            {
                mensaje = "No se pudo identificar al usuario autenticado."
            });
        }

        try
        {
            var asignacion =
                await _asignacionService.CrearAsync(
                    dto,
                    idUsuario.Value,
                    cancellationToken
                );

            return CreatedAtRoute(
                "ObtenerAsignacionPorId",
                new
                {
                    idAsignacion = asignacion.IdAsignacion
                },
                asignacion
            );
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
    // 6. ACTUALIZAR ASIGNACION
    // PUT: api/AsignacionActivo/5
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPut("{idAsignacion:int}")]
    public async Task<ActionResult<AsignacionActivoRespuestaDto>>
        ActualizarAsync(
            int idAsignacion,
            [FromBody] ActualizarAsignacionActivoDto dto,
            CancellationToken cancellationToken)
    {
        int? idUsuario = ObtenerIdUsuarioActual();

        if (!idUsuario.HasValue)
        {
            return Unauthorized(new
            {
                mensaje = "No se pudo identificar al usuario autenticado."
            });
        }

        try
        {
            var asignacion =
                await _asignacionService.ActualizarAsync(
                    idAsignacion,
                    dto,
                    idUsuario.Value,
                    cancellationToken
                );

            return Ok(asignacion);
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
    // 7. CAMBIAR ESTADO DE ASIGNACION
    // PATCH: api/AsignacionActivo/5/estado
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPatch("{idAsignacion:int}/estado")]
    public async Task<IActionResult> CambiarEstadoAsync(
        int idAsignacion,
        [FromQuery] string estado,
        CancellationToken cancellationToken)
    {
        int? idUsuario = ObtenerIdUsuarioActual();

        if (!idUsuario.HasValue)
        {
            return Unauthorized(new
            {
                mensaje = "No se pudo identificar al usuario autenticado."
            });
        }

        try
        {
            await _asignacionService.CambiarEstadoAsync(
                idAsignacion,
                estado,
                idUsuario.Value,
                cancellationToken
            );

            return NoContent();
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
    // 8. REGISTRAR DEVOLUCION DE UN ACTIVO
    // POST: api/AsignacionActivo/detalles/5/devolucion
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPost("detalles/{idDetalleAsignacion:int}/devolucion")]
    public async Task<ActionResult<DetalleAsignacionActivoRespuestaDto>>
        RegistrarDevolucionAsync(
            int idDetalleAsignacion,
            [FromBody] RegistrarDevolucionActivoDto dto,
            CancellationToken cancellationToken)
    {
        int? idUsuario = ObtenerIdUsuarioActual();

        if (!idUsuario.HasValue)
        {
            return Unauthorized(new
            {
                mensaje = "No se pudo identificar al usuario autenticado."
            });
        }

        try
        {
            var devolucion =
                await _asignacionService.RegistrarDevolucionAsync(
                    idDetalleAsignacion,
                    dto,
                    idUsuario.Value,
                    cancellationToken
                );

            return Ok(devolucion);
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
    // 9. OBTENER ID DEL USUARIO AUTENTICADO
    // ==========================================

    private int? ObtenerIdUsuarioActual()
    {
        string? valorIdUsuario =
            User.FindFirst("idUsuario")?.Value
            ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (int.TryParse(valorIdUsuario, out int idUsuario) &&
            idUsuario > 0)
        {
            return idUsuario;
        }

        return null;
    }
}
