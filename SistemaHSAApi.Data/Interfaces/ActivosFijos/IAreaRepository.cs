
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Interfaces.ActivosFijos;

public interface IAreaRepository
{
    // Obtener todas las areas
    Task<IReadOnlyList<Area>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    // Obtener solamente las areas activas
    Task<IReadOnlyList<Area>> ObtenerActivosAsync(
        CancellationToken cancellationToken = default
    );

    // Buscar un area por identificador
    Task<Area?> ObtenerPorIdAsync(
        int idArea,
        CancellationToken cancellationToken = default
    );

    // Obtener areas pertenecientes a un servicio hospitalario
    Task<IReadOnlyList<Area>> ObtenerPorServicioAsync(
        int idServicio,
        CancellationToken cancellationToken = default
    );

    // Verificar si existe un area
    Task<bool> ExisteAsync(
        int idArea,
        CancellationToken cancellationToken = default
    );

    // Registrar una nueva area
    Task AgregarAsync(
        Area area,
        CancellationToken cancellationToken = default
    );

    // Actualizar un area existente
    Task ActualizarAsync(
        Area area,
        CancellationToken cancellationToken = default
    );

    // Activar o desactivar un area
    Task CambiarEstadoAsync(
        int idArea,
        bool activo,
        CancellationToken cancellationToken = default
    );
}
