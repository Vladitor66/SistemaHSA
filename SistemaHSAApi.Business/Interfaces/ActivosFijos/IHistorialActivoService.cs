
using SistemaHSAApi.Business.DTOs.ActivosFijos;

namespace SistemaHSAApi.Business.Interfaces.ActivosFijos;

public interface IHistorialActivoService
{
    // ==========================================
    // CONSULTAS DEL HISTORIAL
    // ==========================================

    Task<IReadOnlyList<HistorialActivoRespuestaDto>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    Task<HistorialActivoRespuestaDto?> ObtenerPorIdAsync(
        int idHistorial,
        CancellationToken cancellationToken = default
    );

    Task<IReadOnlyList<HistorialActivoRespuestaDto>> ObtenerPorActivoAsync(
        string codigoInstitucional,
        CancellationToken cancellationToken = default
    );

    Task<IReadOnlyList<HistorialActivoRespuestaDto>> ObtenerPorTipoMovimientoAsync(
        int idTipoMovimiento,
        CancellationToken cancellationToken = default
    );

    Task<IReadOnlyList<HistorialActivoRespuestaDto>> ObtenerPorPeriodoAsync(
        DateTime fechaInicio,
        DateTime fechaFin,
        CancellationToken cancellationToken = default
    );

    // ==========================================
    // MANTENIMIENTO DE ACTIVOS
    // ==========================================

    // Registrar e iniciar mantenimiento
    Task<HistorialActivoRespuestaDto> RegistrarMantenimientoAsync(
        RegistrarMantenimientoDto dto,
        int idUsuarioRegistro,
        CancellationToken cancellationToken = default
    );

    // Finalizar mantenimiento
    Task<HistorialActivoRespuestaDto> FinalizarMantenimientoAsync(
        string codigoInstitucional,
        FinalizarMantenimientoDto dto,
        int idUsuarioFinalizacion,
        CancellationToken cancellationToken = default
    );

    // ==========================================
    // TRASLADAR UN ACTIVO
    // ==========================================

    Task<HistorialActivoRespuestaDto> TrasladarActivoAsync(
        string codigoInstitucional,
        TrasladarActivoDto dto,
        int idUsuarioRegistro,
        CancellationToken cancellationToken = default
    );


}
