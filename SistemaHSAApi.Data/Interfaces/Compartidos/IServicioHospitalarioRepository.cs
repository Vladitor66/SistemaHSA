
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Interfaces.Compartidos;

public interface IServicioHospitalarioRepository
{
    // Obtener todos los servicios hospitalarios
    Task<IReadOnlyList<ServicioHospitalario>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    // Buscar servicio por identificador
    Task<ServicioHospitalario?> ObtenerPorIdAsync(
        int idServicio,
        CancellationToken cancellationToken = default
    );

    // Verificar si un servicio existe y esta activo
    Task<bool> ExisteActivoAsync(
        int idServicio,
        CancellationToken cancellationToken = default
    );

    // Verificar si el nombre ya existe
    Task<bool> ExisteNombreAsync(
        string nombreServicio,
        int? idServicioExcluir = null,
        CancellationToken cancellationToken = default
    );

    // Registrar un nuevo servicio
    Task AgregarAsync(
        ServicioHospitalario servicio,
        CancellationToken cancellationToken = default
    );

    // Actualizar un servicio existente
    Task ActualizarAsync(
        ServicioHospitalario servicio,
        CancellationToken cancellationToken = default
    );

    // Activar o desactivar un servicio
    Task CambiarEstadoAsync(
        int idServicio,
        bool activo,
        CancellationToken cancellationToken = default
    );
}
