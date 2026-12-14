
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Interfaces.ActivosFijos;

public interface IUbicacionRepository
{
    // Obtener todas las ubicaciones
    Task<IReadOnlyList<Ubicacion>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    // Obtener solamente las ubicaciones activas
    Task<IReadOnlyList<Ubicacion>> ObtenerActivosAsync(
        CancellationToken cancellationToken = default
    );

    // Buscar una ubicacion por identificador
    Task<Ubicacion?> ObtenerPorIdAsync(
        int idUbicacion,
        CancellationToken cancellationToken = default
    );

    // Buscar una ubicacion por codigo
    Task<Ubicacion?> ObtenerPorCodigoAsync(
        string codigoUbicacion,
        CancellationToken cancellationToken = default
    );

    // Obtener ubicaciones pertenecientes a un area
    Task<IReadOnlyList<Ubicacion>> ObtenerPorAreaAsync(
        int idArea,
        CancellationToken cancellationToken = default
    );

    // Verificar si existe un codigo de ubicacion
    Task<bool> ExisteCodigoAsync(
        string codigoUbicacion,
        int? idUbicacionExcluir = null,
        CancellationToken cancellationToken = default
    );

    // Registrar una nueva ubicacion
    Task AgregarAsync(
        Ubicacion ubicacion,
        CancellationToken cancellationToken = default
    );

    // Actualizar una ubicacion existente
    Task ActualizarAsync(
        Ubicacion ubicacion,
        CancellationToken cancellationToken = default
    );

    // Activar o desactivar una ubicacion
    Task CambiarEstadoAsync(
        int idUbicacion,
        bool activo,
        CancellationToken cancellationToken = default
    );
}
