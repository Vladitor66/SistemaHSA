
using SistemaHSAApi.Business.DTOs.ActivosFijos;

namespace SistemaHSAApi.Business.Interfaces.ActivosFijos.QR;

public interface IActivoFijoQrService
{
    Task<ActivoFijoRespuestaDto?> ObtenerPorTokenQrAsync(
        string tokenQr,
        CancellationToken cancellationToken = default
    );
}
