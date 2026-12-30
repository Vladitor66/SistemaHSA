
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

using SistemaHSAApi.Business.DTOs.Compartidos;

namespace SistemaHSAApi.Business.Interfaces.Compartidos;

public interface IUsuarioAdminService
{
    Task<IReadOnlyList<UsuarioResumenDto>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    Task<IReadOnlyList<PersonalDisponibleUsuarioDto>>
        ObtenerPersonalSinCuentaAsync(
            CancellationToken cancellationToken = default
        );

    Task<UsuarioResumenDto?> ObtenerPorIdAsync(
        int idUsuario,
        CancellationToken cancellationToken = default
    );

    Task<UsuarioResumenDto> CrearAsync(
        CrearUsuarioDto dto,
        CancellationToken cancellationToken = default
    );

    Task CambiarEstadoAsync(
        int idUsuario,
        CambiarEstadoUsuarioDto dto,
        CancellationToken cancellationToken = default
    );

    Task CambiarRolAsync(
        int idUsuario,
        CambiarRolUsuarioDto dto,
        CancellationToken cancellationToken = default
    );

    Task RestablecerClaveAsync(
        int idUsuario,
        RestablecerClaveUsuarioDto dto,
        CancellationToken cancellationToken = default
    );
}
