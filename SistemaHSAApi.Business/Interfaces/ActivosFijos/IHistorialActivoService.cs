
using SistemaHSAApi.Business.DTOs.ActivosFijos;

namespace SistemaHSAApi.Business.Interfaces.ActivosFijos;

public interface IHistorialActivoService
{
    // Obtener todos los movimientos del historial
    Task<IReadOnlyList<HistorialActivoRespuestaDto>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    // Buscar un movimiento por identificador
    Task<HistorialActivoRespuestaDto?> ObtenerPorIdAsync(
        int idHistorial,
        CancellationToken cancellationToken = default
    );

    // Obtener historial de un activo especifico
    Task<IReadOnlyList<HistorialActivoRespuestaDto>> ObtenerPorActivoAsync(
        string codigoInstitucional,
        CancellationToken cancellationToken = default
    );

    // Obtener movimientos por tipo
    Task<IReadOnlyList<HistorialActivoRespuestaDto>> ObtenerPorTipoMovimientoAsync(
        int idTipoMovimiento,
        CancellationToken cancellationToken = default
    );

    // Obtener movimientos dentro de un periodo
    Task<IReadOnlyList<HistorialActivoRespuestaDto>> ObtenerPorPeriodoAsync(
        DateTime fechaInicio,
        DateTime fechaFin,
        CancellationToken cancellationToken = default
    );
}
