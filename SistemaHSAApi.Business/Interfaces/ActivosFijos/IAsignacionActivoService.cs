
using SistemaHSAApi.Business.DTOs.ActivosFijos;

namespace SistemaHSAApi.Business.Interfaces.ActivosFijos;

public interface IAsignacionActivoService
{
    // Obtener todas las asignaciones
    Task<IReadOnlyList<AsignacionActivoRespuestaDto>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    // Buscar una asignacion por identificador
    Task<AsignacionActivoRespuestaDto?> ObtenerPorIdAsync(
        int idAsignacion,
        CancellationToken cancellationToken = default
    );

    // Buscar una asignacion por numero
    Task<AsignacionActivoRespuestaDto?> ObtenerPorNumeroAsync(
        string numeroAsignacion,
        CancellationToken cancellationToken = default
    );

    // Obtener asignaciones de un trabajador
    Task<IReadOnlyList<AsignacionActivoRespuestaDto>> ObtenerPorPersonalAsync(
        int idPersonal,
        CancellationToken cancellationToken = default
    );

    // Registrar una asignacion con sus bienes
    Task<AsignacionActivoRespuestaDto> CrearAsync(
        CrearAsignacionActivoDto dto,
        int idUsuarioRegistro,
        CancellationToken cancellationToken = default
    );

    // Actualizar los datos generales de una asignacion
    Task<AsignacionActivoRespuestaDto> ActualizarAsync(
        int idAsignacion,
        ActualizarAsignacionActivoDto dto,
        int idUsuarioModificacion,
        CancellationToken cancellationToken = default
    );

    // Cambiar el estado de una asignacion
    Task CambiarEstadoAsync(
        int idAsignacion,
        string estado,
        int idUsuarioModificacion,
        CancellationToken cancellationToken = default
    );

    // Registrar la devolucion individual de un activo
    Task<DetalleAsignacionActivoRespuestaDto> RegistrarDevolucionAsync(
        int idDetalleAsignacion,
        RegistrarDevolucionActivoDto dto,
        int idUsuarioDevolucion,
        CancellationToken cancellationToken = default
    );
}
