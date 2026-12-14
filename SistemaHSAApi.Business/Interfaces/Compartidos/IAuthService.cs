
using SistemaHSAApi.Business.DTOs.Compartidos;

namespace SistemaHSAApi.Business.Interfaces.Compartidos;

public interface IAuthService
{
    Task<LoginRespuestaDto?> IniciarSesionAsync(
        LoginSolicitudDto solicitud,
        CancellationToken cancellationToken = default
    );
}
