
using System.Threading;
using System.Threading.Tasks;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using SistemaHSAApi.Business.DTOs.Compartidos;
using SistemaHSAApi.Business.Interfaces.Compartidos;

namespace SistemaHSA.Controllers.Compartidos;

[ApiController]
[Route("api/[controller]")]
public class LoginController : ControllerBase
{
    private readonly IAuthService _authService;

    public LoginController(IAuthService authService)
    {
        _authService = authService;
    }

    // ==========================================
    // INICIAR SESION
    // POST: api/Login
    // ==========================================

    [AllowAnonymous]
    [HttpPost]
    [ProducesResponseType(
        typeof(LoginRespuestaDto),
        StatusCodes.Status200OK
    )]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<LoginRespuestaDto>>
        IniciarSesionAsync(
            [FromBody] LoginSolicitudDto solicitud,
            CancellationToken cancellationToken)
    {
        var respuesta = await _authService.IniciarSesionAsync(
            solicitud,
            cancellationToken
        );

        if (respuesta == null)
        {
            return Unauthorized(new
            {
                mensaje = "Nombre de usuario o contraseña incorrectos."
            });
        }

        return Ok(respuesta);
    }
}
