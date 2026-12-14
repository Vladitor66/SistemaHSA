
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Interfaces.Compartidos;

public interface IPersonalRepository
{
    // Buscar un trabajador por identificador
    Task<Personal?> ObtenerPorIdAsync(
        int idPersonal,
        CancellationToken cancellationToken = default
    );
}
