
using System;
using System.Threading;
using System.Threading.Tasks;

using SistemaHSAApi.Business.DTOs.ActivosFijos;
using SistemaHSAApi.Business.Interfaces.ActivosFijos.QR;
using SistemaHSAApi.Business.Interfaces.ActivosFijos;

using SistemaHSAApi.Data.Interfaces.ActivosFijos;

namespace SistemaHSAApi.Business.Services.ActivosFijos.QR;

public class ActivoFijoQrService : IActivoFijoQrService
{
    private readonly IActivoFijoRepository _activoFijoRepository;
    private readonly IActivoFijoService _activoFijoService;

    public ActivoFijoQrService(
        IActivoFijoRepository activoFijoRepository,
        IActivoFijoService activoFijoService)
    {
        _activoFijoRepository = activoFijoRepository;
        _activoFijoService = activoFijoService;
    }

    // ==========================================
    // CONSULTAR ACTIVO MEDIANTE TOKEN QR
    // ==========================================

    public async Task<ActivoFijoRespuestaDto?> ObtenerPorTokenQrAsync(
        string tokenQr,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(tokenQr))
        {
            throw new ArgumentException(
                "El token QR es obligatorio."
            );
        }

        string token = tokenQr.Trim();

        // Los tokens actuales se generan mediante NEWID().
        if (!Guid.TryParse(token, out _))
        {
            throw new ArgumentException(
                "El código QR no tiene un formato válido."
            );
        }

        // Buscar el activo utilizando el índice único de TokenQr.

        var activo = await _activoFijoRepository.ObtenerPorTokenQrAsync(
            token,
            cancellationToken
        );

        if (activo == null)
        {
            return null;
        }

        // Recuperar la respuesta completa mediante el servicio existente.

        return await _activoFijoService.ObtenerPorCodigoAsync(
            activo.CodigoInstitucional,
            cancellationToken
        );
    }
}
