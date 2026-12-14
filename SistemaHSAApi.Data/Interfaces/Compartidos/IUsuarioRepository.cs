
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Interfaces.Compartidos;

public interface IUsuarioRepository
{
    // Buscar un usuario por nombre de usuario
    Task<Usuario?> ObtenerPorNombreUsuarioAsync(
        string nombreUsuario,
        CancellationToken cancellationToken = default
    );
}
