using SistemaHSAApi.Business.DTOs.ActivosFijos;

namespace SistemaHSAApi.Business.Interfaces.ActivosFijos;

public interface IActivoFijoService
{
    // Obtener todos los activos
    Task<IReadOnlyList<ActivoFijoRespuestaDto>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    // Buscar un activo por codigo institucional
    Task<ActivoFijoRespuestaDto?> ObtenerPorCodigoAsync(
        string codigoInstitucional,
        CancellationToken cancellationToken = default
    );

    // Registrar un nuevo activo
    Task<ActivoFijoRespuestaDto> CrearAsync(
        CrearActivoFijoDto dto,
        int idUsuario,
        CancellationToken cancellationToken = default
    );

    // Actualizar un activo identificando al usuario
    Task<ActivoFijoRespuestaDto> ActualizarAsync(
        string codigoInstitucional,
        ActualizarActivoFijoDto dto,
        int idUsuario,
        CancellationToken cancellationToken = default
    );

    // Dar de baja un activo y registrar el movimiento en el historial
    Task<ActivoFijoRespuestaDto> DarDeBajaAsync(
        string codigoInstitucional,
        RegistrarBajaActivoDto dto,
        int idUsuario,
        CancellationToken cancellationToken = default
    );
}
