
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
public class ParametroController : ControllerBase
{
    private readonly IParametroService _parametroService;

    public ParametroController(IParametroService parametroService)
    {
        _parametroService = parametroService;
    }

    // ==========================================
    // 1. OBTENER TODOS LOS PARAMETROS
    // GET: api/Parametro
    // ==========================================

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ParametroRespuestaDto>>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken)
    {
        var parametros = await _parametroService.ObtenerTodosAsync(
            cancellationToken);

        return Ok(parametros);
    }

    // ==========================================
    // 2. BUSCAR PARAMETRO POR ID
    // GET: api/Parametro/5
    // ==========================================

    [HttpGet("{idParametro:int}")]
    public async Task<ActionResult<ParametroRespuestaDto>>
        ObtenerPorIdAsync(
            int idParametro,
            CancellationToken cancellationToken)
    {
        var parametro = await _parametroService.ObtenerPorIdAsync(
            idParametro,
            cancellationToken);

        if (parametro == null)
        {
            return NotFound(new
            {
                mensaje = $"No existe el parametro con ID {idParametro}."
            });
        }

        return Ok(parametro);
    }

    // ==========================================
    // 3. BUSCAR PARAMETRO POR CODIGO
    // GET: api/Parametro/codigo/EST_DISPONIBLE
    // ==========================================

    [HttpGet("codigo/{codigo}")]
    public async Task<ActionResult<ParametroRespuestaDto>>
        ObtenerPorCodigoAsync(
            string codigo,
            CancellationToken cancellationToken)
    {
        try
        {
            var parametro = await _parametroService.ObtenerPorCodigoAsync(
                codigo,
                cancellationToken);

            if (parametro == null)
            {
                return NotFound(new
                {
                    mensaje = $"No existe el parametro con codigo {codigo}."
                });
            }

            return Ok(parametro);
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
    // 4. OBTENER PARAMETROS POR PADRE
    // GET: api/Parametro/padre
    // GET: api/Parametro/padre?idParametroPadre=5
    // ==========================================

    [HttpGet("padre")]
    public async Task<ActionResult<IReadOnlyList<ParametroRespuestaDto>>>
        ObtenerPorPadreAsync(
            [FromQuery] int? idParametroPadre,
            CancellationToken cancellationToken)
    {
        try
        {
            var parametros = await _parametroService.ObtenerPorPadreAsync(
                idParametroPadre,
                cancellationToken);

            return Ok(parametros);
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
    // 5. REGISTRAR NUEVO PARAMETRO
    // POST: api/Parametro
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPost]
    public async Task<ActionResult<ParametroRespuestaDto>>
        CrearAsync(
            [FromBody] CrearParametroDto dto,
            CancellationToken cancellationToken)
    {
        try
        {
            var parametro = await _parametroService.CrearAsync(
                dto,
                cancellationToken);

            return StatusCode(201, parametro);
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
    // 6. ACTUALIZAR PARAMETRO
    // PUT: api/Parametro/5
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPut("{idParametro:int}")]
    public async Task<ActionResult<ParametroRespuestaDto>>
        ActualizarAsync(
            int idParametro,
            [FromBody] ActualizarParametroDto dto,
            CancellationToken cancellationToken)
    {
        try
        {
            var parametro = await _parametroService.ActualizarAsync(
                idParametro,
                dto,
                cancellationToken);

            return Ok(parametro);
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
    // 7. ACTIVAR O DESACTIVAR PARAMETRO
    // PATCH: api/Parametro/5/estado?activo=false
    // ==========================================

    [Authorize(Roles = "ADMINISTRADOR")]
    [HttpPatch("{idParametro:int}/estado")]
    public async Task<IActionResult> CambiarEstadoAsync(
        int idParametro,
        [FromQuery] bool activo,
        CancellationToken cancellationToken)
    {
        try
        {
            await _parametroService.CambiarEstadoAsync(
                idParametro,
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
