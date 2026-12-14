
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Interfaces.ActivosFijos;

public interface IAsignacionActivoRepository
{
    // Obtener todas las asignaciones
    Task<IReadOnlyList<AsignacionActivo>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    // Obtener una asignacion por identificador
    Task<AsignacionActivo?> ObtenerPorIdAsync(
        int idAsignacion,
        CancellationToken cancellationToken = default
    );

    // Buscar una asignacion por numero
    Task<AsignacionActivo?> ObtenerPorNumeroAsync(
        string numeroAsignacion,
        CancellationToken cancellationToken = default
    );

    // Obtener asignaciones de un trabajador
    Task<IReadOnlyList<AsignacionActivo>> ObtenerPorPersonalAsync(
        int idPersonal,
        CancellationToken cancellationToken = default
    );

    // Verificar si existe un numero de asignacion
    Task<bool> ExisteNumeroAsync(
        string numeroAsignacion,
        int? idAsignacionExcluir = null,
        CancellationToken cancellationToken = default
    );

    // Registrar una nueva asignacion
    Task AgregarAsync(
        AsignacionActivo asignacion,
        CancellationToken cancellationToken = default
    );

    // Actualizar una asignacion existente
    Task ActualizarAsync(
        AsignacionActivo asignacion,
        CancellationToken cancellationToken = default
    );

    // Cambiar el estado de una asignacion
    Task CambiarEstadoAsync(
        int idAsignacion,
        string estado,
        CancellationToken cancellationToken = default
    );
}
