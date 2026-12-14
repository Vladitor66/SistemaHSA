
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Interfaces.ActivosFijos;

public interface IAuditoriaModificacionRepository
{
    // Obtener todos los registros de auditoria
    Task<IReadOnlyList<AuditoriaModificacion>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    // Buscar un registro por identificador
    Task<AuditoriaModificacion?> ObtenerPorIdAsync(
        int idModificacion,
        CancellationToken cancellationToken = default
    );

    // Consultar modificaciones realizadas por un usuario
    Task<IReadOnlyList<AuditoriaModificacion>> ObtenerPorUsuarioAsync(
        int idUsuario,
        CancellationToken cancellationToken = default
    );

    // Consultar modificaciones de una tabla
    Task<IReadOnlyList<AuditoriaModificacion>> ObtenerPorTablaAsync(
        string nombreTabla,
        CancellationToken cancellationToken = default
    );

    // Consultar auditoria dentro de un periodo
    Task<IReadOnlyList<AuditoriaModificacion>> ObtenerPorPeriodoAsync(
        DateTime fechaInicio,
        DateTime fechaFin,
        CancellationToken cancellationToken = default
    );

    // Registrar un nuevo evento de auditoria
    Task AgregarAsync(
        AuditoriaModificacion modificacion,
        CancellationToken cancellationToken = default
    );
}
