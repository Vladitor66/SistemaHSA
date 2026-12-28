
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
[Authorize(Roles = "ADMINISTRADOR")]
public class UsuariosController : ControllerBase
{
    private readonly IUsuarioAdminService _usuarioService;

    public UsuariosController(
        IUsuarioAdminService usuarioService)
    {
        _usuarioService = usuarioService;
    }

    // ==========================================
    // 1. LISTAR CUENTAS
    // GET: api/Usuarios
    // ==========================================

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<UsuarioResumenDto>>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken)
    {
        var usuarios = await _usuarioService.ObtenerTodosAsync(
            cancellationToken
        );

        return Ok(usuarios);
    }

    // ==========================================
    // 2. PERSONAL SIN CUENTA
    // GET: api/Usuarios/personal-disponible
    // ==========================================

    [HttpGet("personal-disponible")]
    public async Task<ActionResult<IReadOnlyList<PersonalDisponibleUsuarioDto>>>
        ObtenerPersonalSinCuentaAsync(
            CancellationToken cancellationToken)
    {
        var personal =
            await _usuarioService.ObtenerPersonalSinCuentaAsync(
                cancellationToken
            );

        return Ok(personal);
    }

    // ==========================================
    // 3. CONSULTAR USUARIO
    // GET: api/Usuarios/5
    // ==========================================

    [HttpGet("{idUsuario:int}")]
    public async Task<ActionResult<UsuarioResumenDto>>
        ObtenerPorIdAsync(
            int idUsuario,
            CancellationToken cancellationToken)
    {
        try
        {
            var usuario = await _usuarioService.ObtenerPorIdAsync(
                idUsuario,
                cancellationToken
            );

            if (usuario == null)
            {
                return NotFound(new
                {
                    mensaje = "No se encontró la cuenta solicitada."
                });
            }

            return Ok(usuario);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensaje = ex.Message });
        }
    }

    // ==========================================
    // 4. CREAR CUENTA
    // POST: api/Usuarios
    // ==========================================

    [HttpPost]
    public async Task<ActionResult<UsuarioResumenDto>>
        CrearAsync(
            [FromBody] CrearUsuarioDto dto,
            CancellationToken cancellationToken)
    {
        try
        {
            var usuario = await _usuarioService.CrearAsync(
                dto,
                cancellationToken
            );

            return StatusCode(
                StatusCodes.Status201Created,
                usuario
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
    // 5. ACTIVAR / DESACTIVAR
    // PATCH: api/Usuarios/5/estado
    // ==========================================

    [HttpPatch("{idUsuario:int}/estado")]
    public async Task<IActionResult> CambiarEstadoAsync(
        int idUsuario,
        [FromBody] CambiarEstadoUsuarioDto dto,
        CancellationToken cancellationToken)
    {
        try
        {
            await _usuarioService.CambiarEstadoAsync(
                idUsuario,
                dto,
                cancellationToken
            );

            return Ok(new
            {
                mensaje = "El estado de la cuenta fue actualizado."
            });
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
    // 6. CAMBIAR ROL
    // PATCH: api/Usuarios/5/rol
    // ==========================================

    [HttpPatch("{idUsuario:int}/rol")]
    public async Task<IActionResult> CambiarRolAsync(
        int idUsuario,
        [FromBody] CambiarRolUsuarioDto dto,
        CancellationToken cancellationToken)
    {
        try
        {
            await _usuarioService.CambiarRolAsync(
                idUsuario,
                dto,
                cancellationToken
            );

            return Ok(new
            {
                mensaje = "El rol de la cuenta fue actualizado."
            });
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
    // 7. RESTABLECER CONTRASEÑA
    // PATCH: api/Usuarios/5/clave
    // ==========================================

    [HttpPatch("{idUsuario:int}/clave")]
    public async Task<IActionResult> RestablecerClaveAsync(
        int idUsuario,
        [FromBody] RestablecerClaveUsuarioDto dto,
        CancellationToken cancellationToken)
    {
        try
        {
            await _usuarioService.RestablecerClaveAsync(
                idUsuario,
                dto,
                cancellationToken
            );

            return Ok(new
            {
                mensaje = "La contraseña fue restablecida correctamente."
            });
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
}
