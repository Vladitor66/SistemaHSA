
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Interfaces.Compartidos;

public interface IUsuarioRepository
{
    Task<Usuario?> ObtenerPorNombreUsuarioAsync(
        string nombreUsuario,
        CancellationToken cancellationToken = default
    );

    Task<IReadOnlyList<Usuario>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    Task<Usuario?> ObtenerPorIdAsync(
        int idUsuario,
        CancellationToken cancellationToken = default
    );

    Task<IReadOnlyList<Personal>> ObtenerPersonalSinCuentaAsync(
        CancellationToken cancellationToken = default
    );

    Task<bool> ExisteNombreUsuarioAsync(
        string nombreUsuario,
        int? idUsuarioExcluir = null,
        CancellationToken cancellationToken = default
    );

    Task<bool> ExisteCuentaParaPersonalAsync(
        int idPersonal,
        CancellationToken cancellationToken = default
    );

    Task<int> ContarAdministradoresActivosAsync(
        CancellationToken cancellationToken = default
    );

    Task AgregarAsync(
        Usuario usuario,
        CancellationToken cancellationToken = default
    );

    Task ActualizarAsync(
        Usuario usuario,
        CancellationToken cancellationToken = default
    );
}
