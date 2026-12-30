
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Interfaces.ActivosFijos;

public interface IActivoFijoRepository
{
    Task<IReadOnlyList<ActivoFijo>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    Task<ActivoFijo?> ObtenerPorCodigoAsync(
        string codigoInstitucional,
        CancellationToken cancellationToken = default
    );

    Task<ActivoFijo?> ObtenerPorTokenQrAsync(
        string tokenQr,
        CancellationToken cancellationToken = default
    );

    Task<bool> ExisteAsync(
        string codigoInstitucional,
        CancellationToken cancellationToken = default
    );

    Task<bool> TieneActivosAsociadosAsync(
        int idUbicacion,
        CancellationToken cancellationToken = default
    );

    Task AgregarAsync(
        ActivoFijo activo,
        CancellationToken cancellationToken = default
    );

    Task ActualizarAsync(
        ActivoFijo activo,
        CancellationToken cancellationToken = default
    );
}
