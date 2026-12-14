
using SistemaHSAApi.Business.DTOs.ActivosFijos;

namespace SistemaHSAApi.Business.Interfaces.ActivosFijos;

public interface IUbicacionService
{
    // Obtener todas las ubicaciones
    Task<IReadOnlyList<UbicacionRespuestaDto>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    // Obtener solamente las ubicaciones activas
    Task<IReadOnlyList<UbicacionRespuestaDto>> ObtenerActivosAsync(
        CancellationToken cancellationToken = default
    );

    // Buscar una ubicacion por identificador
    Task<UbicacionRespuestaDto?> ObtenerPorIdAsync(
        int idUbicacion,
        CancellationToken cancellationToken = default
    );

    // Buscar una ubicacion por codigo
    Task<UbicacionRespuestaDto?> ObtenerPorCodigoAsync(
        string codigoUbicacion,
        CancellationToken cancellationToken = default
    );

    // Obtener ubicaciones pertenecientes a un area
    Task<IReadOnlyList<UbicacionRespuestaDto>> ObtenerPorAreaAsync(
        int idArea,
        CancellationToken cancellationToken = default
    );

    // Registrar una nueva ubicacion
    Task<UbicacionRespuestaDto> CrearAsync(
        CrearUbicacionDto dto,
        CancellationToken cancellationToken = default
    );

    // Actualizar una ubicacion existente
    Task<UbicacionRespuestaDto> ActualizarAsync(
        int idUbicacion,
        ActualizarUbicacionDto dto,
        CancellationToken cancellationToken = default
    );

    // Activar o desactivar una ubicacion
    Task CambiarEstadoAsync(
        int idUbicacion,
        bool activo,
        CancellationToken cancellationToken = default
    );
}
