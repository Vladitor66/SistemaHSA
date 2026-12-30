
using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using SistemaHSAApi.Business.DTOs.Compartidos;
using SistemaHSAApi.Business.Interfaces.Compartidos;

namespace SistemaHSA.Controllers.Compartidos;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PersonalController : ControllerBase
{
    private readonly IPersonalService _personalService;

    public PersonalController(
        IPersonalService personalService)
    {
        _personalService = personalService;
    }

    // ==========================================
    // 1. OBTENER TODO EL PERSONAL
    // GET: api/Personal
    // ==========================================

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<PersonalResumenDto>>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken)
    {
        var personal = await _personalService.ObtenerTodosAsync(
            cancellationToken
        );

        return Ok(personal);
    }

    // ==========================================
    // 2. OBTENER PERSONAL POR ID
    // GET: api/Personal/5
    // ==========================================

    [HttpGet("{idPersonal:int}")]
    public async Task<ActionResult<PersonalResumenDto>>
        ObtenerPorIdAsync(
            int idPersonal,
            CancellationToken cancellationToken)
    {
        try
        {
            var personal = await _personalService.ObtenerPorIdAsync(
                idPersonal,
                cancellationToken
            );

            if (personal == null)
            {
                return NotFound(new
                {
                    mensaje = "No se encontró el trabajador solicitado."
                });
            }

            return Ok(personal);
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
    // 3. REGISTRAR PERSONAL
    // POST: api/Personal
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPost]
    public async Task<ActionResult<PersonalResumenDto>>
        CrearAsync(
            [FromBody] CrearPersonalDto dto,
            CancellationToken cancellationToken)
    {
        try
        {
            var personal = await _personalService.CrearAsync(
                dto,
                cancellationToken
            );

            // RESPUESTA 201 SIN GENERACION AUTOMATICA DE RUTA

            return StatusCode(
                StatusCodes.Status201Created,
                personal
            );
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
        catch (KeyNotFoundException ex)
        {
            return NotFound(new
            {
                mensaje = ex.Message
            });
        }
    }

    // ==========================================
    // 4. ACTUALIZAR PERSONAL
    // PUT: api/Personal/5
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPut("{idPersonal:int}")]
    public async Task<ActionResult<PersonalResumenDto>>
        ActualizarAsync(
            int idPersonal,
            [FromBody] ActualizarPersonalDto dto,
            CancellationToken cancellationToken)
    {
        try
        {
            var personal = await _personalService.ActualizarAsync(
                idPersonal,
                dto,
                cancellationToken
            );

            return Ok(personal);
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
    // 5. CAMBIAR ESTADO DEL PERSONAL
    // PATCH: api/Personal/5/estado
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPatch("{idPersonal:int}/estado")]
    public async Task<IActionResult> CambiarEstadoAsync(
        int idPersonal,
        [FromBody] CambiarEstadoPersonalDto dto,
        CancellationToken cancellationToken)
    {
        try
        {
            await _personalService.CambiarEstadoAsync(
                idPersonal,
                dto,
                cancellationToken
            );

            return Ok(new
            {
                mensaje = "El estado del trabajador fue actualizado correctamente."
            });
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
    // 6. OBTENER SERVICIOS HOSPITALARIOS ACTIVOS
    // GET: api/Personal/servicios
    // ==========================================

    [HttpGet("servicios")]
    public async Task<ActionResult<IReadOnlyList<ServicioHospitalarioResumenDto>>>
        ObtenerServiciosAsync(
            CancellationToken cancellationToken)
    {
        var servicios =
            await _personalService.ObtenerServiciosActivosAsync(
                cancellationToken
            );

        return Ok(servicios);
    }
}
