
using SistemaHSAApi.Business.DTOs.ActivosFijos;

namespace SistemaHSAApi.Business.Interfaces.ActivosFijos;

public interface IAreaService
{
    // Obtener todas las areas
    Task<IReadOnlyList<AreaRespuestaDto>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    // Obtener solamente las areas activas
    Task<IReadOnlyList<AreaRespuestaDto>> ObtenerActivosAsync(
        CancellationToken cancellationToken = default
    );

    // Buscar un area por identificador
    Task<AreaRespuestaDto?> ObtenerPorIdAsync(
        int idArea,
        CancellationToken cancellationToken = default
    );

    // Obtener areas pertenecientes a un servicio
    Task<IReadOnlyList<AreaRespuestaDto>> ObtenerPorServicioAsync(
        int idServicio,
        CancellationToken cancellationToken = default
    );

    // Registrar una nueva area
    Task<AreaRespuestaDto> CrearAsync(
        CrearAreaDto dto,
        CancellationToken cancellationToken = default
    );

    // Actualizar un area existente
    Task<AreaRespuestaDto> ActualizarAsync(
        int idArea,
        ActualizarAreaDto dto,
        CancellationToken cancellationToken = default
    );

    // Activar o desactivar un area
    Task CambiarEstadoAsync(
        int idArea,
        bool activo,
        CancellationToken cancellationToken = default
    );
}
