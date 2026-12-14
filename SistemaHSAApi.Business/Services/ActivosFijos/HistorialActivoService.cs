
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

using SistemaHSAApi.Business.DTOs.ActivosFijos;
using SistemaHSAApi.Business.Interfaces.ActivosFijos;

using SistemaHSAApi.Data.Interfaces.ActivosFijos;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Business.Services.ActivosFijos;

public class HistorialActivoService : IHistorialActivoService
{
    private readonly IHistorialActivoRepository _historialRepository;

    public HistorialActivoService(
        IHistorialActivoRepository historialRepository)
    {
        _historialRepository = historialRepository;
    }

    // ==========================================
    // 1. OBTENER TODO EL HISTORIAL
    // ==========================================

    public async Task<IReadOnlyList<HistorialActivoRespuestaDto>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken = default)
    {
        var historial =
            await _historialRepository.ObtenerTodosAsync(
                cancellationToken);

        return historial.Select(MapearRespuesta).ToList();
    }

    // ==========================================
    // 2. BUSCAR MOVIMIENTO POR ID
    // ==========================================

    public async Task<HistorialActivoRespuestaDto?>
        ObtenerPorIdAsync(
            int idHistorial,
            CancellationToken cancellationToken = default)
    {
        if (idHistorial <= 0)
        {
            throw new ArgumentException(
                "El identificador del historial no es valido.");
        }

        var historial =
            await _historialRepository.ObtenerPorIdAsync(
                idHistorial,
                cancellationToken);

        return historial == null
            ? null
            : MapearRespuesta(historial);
    }

    // ==========================================
    // 3. OBTENER HISTORIAL POR ACTIVO
    // ==========================================

    public async Task<IReadOnlyList<HistorialActivoRespuestaDto>>
        ObtenerPorActivoAsync(
            string codigoInstitucional,
            CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(codigoInstitucional))
        {
            throw new ArgumentException(
                "El codigo institucional es obligatorio.");
        }

        var historial =
            await _historialRepository.ObtenerPorActivoAsync(
                codigoInstitucional.Trim(),
                cancellationToken);

        return historial.Select(MapearRespuesta).ToList();
    }

    // ==========================================
    // 4. OBTENER HISTORIAL POR TIPO DE MOVIMIENTO
    // ==========================================

    public async Task<IReadOnlyList<HistorialActivoRespuestaDto>>
        ObtenerPorTipoMovimientoAsync(
            int idTipoMovimiento,
            CancellationToken cancellationToken = default)
    {
        if (idTipoMovimiento <= 0)
        {
            throw new ArgumentException(
                "El tipo de movimiento no es valido.");
        }

        var historial =
            await _historialRepository.ObtenerPorTipoMovimientoAsync(
                idTipoMovimiento,
                cancellationToken);

        return historial.Select(MapearRespuesta).ToList();
    }

    // ==========================================
    // 5. OBTENER HISTORIAL POR PERIODO
    // ==========================================

    public async Task<IReadOnlyList<HistorialActivoRespuestaDto>>
        ObtenerPorPeriodoAsync(
            DateTime fechaInicio,
            DateTime fechaFin,
            CancellationToken cancellationToken = default)
    {
        if (fechaInicio == default || fechaFin == default)
        {
            throw new ArgumentException(
                "Las fechas del periodo son obligatorias.");
        }

        if (fechaInicio.Date > fechaFin.Date)
        {
            throw new ArgumentException(
                "La fecha inicial no puede ser posterior a la fecha final.");
        }

        var historial =
            await _historialRepository.ObtenerPorPeriodoAsync(
                fechaInicio,
                fechaFin,
                cancellationToken);

        return historial.Select(MapearRespuesta).ToList();
    }

    // ==========================================
    // 6. MAPEAR MODELO A DTO
    // ==========================================

    private static HistorialActivoRespuestaDto MapearRespuesta(
        HistorialActivo historial)
    {
        return new HistorialActivoRespuestaDto
        {
            IdHistorial = historial.IdHistorial,

            CodigoInstitucional = historial.CodigoInstitucional,

            IdUsuario = historial.IdUsuario,

            IdTipoMovimiento = historial.IdTipoMovimiento,

            IdTipoMantenimiento = historial.IdTipoMantenimiento,

            IdEstado = historial.IdEstado,

            IdUbicacion = historial.IdUbicacion,

            FechaMovimiento = historial.FechaMovimiento,

            Descripcion = historial.Descripcion,

            ResponsableMantenimiento =
                historial.ResponsableMantenimiento,

            Costo = historial.Costo,

            Observaciones = historial.Observaciones
        };
    }
}
