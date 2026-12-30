
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

using SistemaHSAApi.Business.DTOs.Compartidos;

namespace SistemaHSAApi.Business.Interfaces.Compartidos;

public interface IPersonalService
{
    Task<IReadOnlyList<PersonalResumenDto>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    Task<PersonalResumenDto?> ObtenerPorIdAsync(
        int idPersonal,
        CancellationToken cancellationToken = default
    );

    Task<PersonalResumenDto> CrearAsync(
        CrearPersonalDto dto,
        CancellationToken cancellationToken = default
    );

    Task<PersonalResumenDto> ActualizarAsync(
        int idPersonal,
        ActualizarPersonalDto dto,
        CancellationToken cancellationToken = default
    );

    Task CambiarEstadoAsync(
        int idPersonal,
        CambiarEstadoPersonalDto dto,
        CancellationToken cancellationToken = default
    );

    Task<IReadOnlyList<ServicioHospitalarioResumenDto>>
        ObtenerServiciosActivosAsync(
            CancellationToken cancellationToken = default
        );
}
