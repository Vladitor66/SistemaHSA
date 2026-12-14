
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Interfaces.ActivosFijos;

public interface IDetalleAsignacionActivoRepository
{
    // Obtener todos los detalles de asignaciones
    Task<IReadOnlyList<DetalleAsignacionActivo>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    // Buscar un detalle por identificador
    Task<DetalleAsignacionActivo?> ObtenerPorIdAsync(
        int idDetalleAsignacion,
        CancellationToken cancellationToken = default
    );

    // Obtener detalles pertenecientes a una asignacion
    Task<IReadOnlyList<DetalleAsignacionActivo>> ObtenerPorAsignacionAsync(
        int idAsignacion,
        CancellationToken cancellationToken = default
    );

    // Obtener historial de asignaciones de un activo
    Task<IReadOnlyList<DetalleAsignacionActivo>> ObtenerPorActivoAsync(
        string codigoInstitucional,
        CancellationToken cancellationToken = default
    );

    // Obtener activos actualmente entregados
    Task<IReadOnlyList<DetalleAsignacionActivo>> ObtenerEntregadosAsync(
        CancellationToken cancellationToken = default
    );

    // Verificar si un activo tiene una custodia vigente
    Task<bool> TieneCustodiaVigenteAsync(
        string codigoInstitucional,
        CancellationToken cancellationToken = default
    );

    // Registrar un detalle de asignacion
    Task AgregarAsync(
        DetalleAsignacionActivo detalle,
        CancellationToken cancellationToken = default
    );

    // Actualizar un detalle de asignacion
    Task ActualizarAsync(
        DetalleAsignacionActivo detalle,
        CancellationToken cancellationToken = default
    );

    // Registrar la devolucion de un activo
    Task RegistrarDevolucionAsync(
        int idDetalleAsignacion,
        int idUsuarioDevolucion,
        DateTime fechaDevolucion,
        CancellationToken cancellationToken = default
    );
}
