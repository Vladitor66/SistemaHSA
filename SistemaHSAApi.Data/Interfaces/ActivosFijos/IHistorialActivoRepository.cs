
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Interfaces.ActivosFijos;

public interface IHistorialActivoRepository
{
    // Obtener todos los registros del historial
    Task<IReadOnlyList<HistorialActivo>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    // Obtener un registro por identificador
    Task<HistorialActivo?> ObtenerPorIdAsync(
        int idHistorial,
        CancellationToken cancellationToken = default
    );

    // Obtener historial de un activo especifico
    Task<IReadOnlyList<HistorialActivo>> ObtenerPorActivoAsync(
        string codigoInstitucional,
        CancellationToken cancellationToken = default
    );

    // Obtener historial por tipo de movimiento
    Task<IReadOnlyList<HistorialActivo>> ObtenerPorTipoMovimientoAsync(
        int idTipoMovimiento,
        CancellationToken cancellationToken = default
    );

    // Obtener historial dentro de un periodo
    Task<IReadOnlyList<HistorialActivo>> ObtenerPorPeriodoAsync(
        DateTime fechaInicio,
        DateTime fechaFin,
        CancellationToken cancellationToken = default
    );

    // Registrar un nuevo movimiento o mantenimiento
    Task AgregarAsync(
        HistorialActivo historial,
        CancellationToken cancellationToken = default
    );
}
