
using Microsoft.EntityFrameworkCore;
using SistemaHSAApi.Data.Data;
using SistemaHSAApi.Data.Interfaces.ActivosFijos;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Repositories.ActivosFijos;

public class HistorialActivoRepository : IHistorialActivoRepository
{
    private readonly SistemaHSAContext _context;

    public HistorialActivoRepository(SistemaHSAContext context)
    {
        _context = context;
    }

    // Obtener todos los registros del historial
    public async Task<IReadOnlyList<HistorialActivo>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default)
    {
        return await _context.HistorialActivos
            .AsNoTracking()
            .Include(h => h.CodigoInstitucionalNavigation)
            .Include(h => h.IdUsuarioNavigation)
            .Include(h => h.IdTipoMovimientoNavigation)
            .Include(h => h.IdTipoMantenimientoNavigation)
            .Include(h => h.IdEstadoNavigation)
            .Include(h => h.IdUbicacionNavigation)
            .OrderByDescending(h => h.FechaMovimiento)
            .ToListAsync(cancellationToken);
    }

    // Obtener un registro por identificador
    public async Task<HistorialActivo?> ObtenerPorIdAsync(
        int idHistorial,
        CancellationToken cancellationToken = default)
    {
        return await _context.HistorialActivos
            .AsNoTracking()
            .Include(h => h.CodigoInstitucionalNavigation)
            .Include(h => h.IdUsuarioNavigation)
            .Include(h => h.IdTipoMovimientoNavigation)
            .Include(h => h.IdTipoMantenimientoNavigation)
            .Include(h => h.IdEstadoNavigation)
            .Include(h => h.IdUbicacionNavigation)
            .FirstOrDefaultAsync(
                h => h.IdHistorial == idHistorial,
                cancellationToken
            );
    }

    // Obtener historial de un activo especifico
    public async Task<IReadOnlyList<HistorialActivo>> ObtenerPorActivoAsync(
        string codigoInstitucional,
        CancellationToken cancellationToken = default)
    {
        return await _context.HistorialActivos
            .AsNoTracking()
            .Include(h => h.IdUsuarioNavigation)
            .Include(h => h.IdTipoMovimientoNavigation)
            .Include(h => h.IdTipoMantenimientoNavigation)
            .Include(h => h.IdEstadoNavigation)
            .Include(h => h.IdUbicacionNavigation)
            .Where(h => h.CodigoInstitucional == codigoInstitucional)
            .OrderByDescending(h => h.FechaMovimiento)
            .ToListAsync(cancellationToken);
    }

    // Obtener historial por tipo de movimiento
    public async Task<IReadOnlyList<HistorialActivo>>
        ObtenerPorTipoMovimientoAsync(
            int idTipoMovimiento,
            CancellationToken cancellationToken = default)
    {
        return await _context.HistorialActivos
            .AsNoTracking()
            .Include(h => h.CodigoInstitucionalNavigation)
            .Include(h => h.IdUsuarioNavigation)
            .Where(h => h.IdTipoMovimiento == idTipoMovimiento)
            .OrderByDescending(h => h.FechaMovimiento)
            .ToListAsync(cancellationToken);
    }

    // Obtener historial dentro de un periodo
    public async Task<IReadOnlyList<HistorialActivo>> ObtenerPorPeriodoAsync(
        DateTime fechaInicio,
        DateTime fechaFin,
        CancellationToken cancellationToken = default)
    {
        if (fechaInicio > fechaFin)
        {
            throw new ArgumentException(
                "La fecha inicial no puede ser posterior a la fecha final."
            );
        }

        DateTime inicio = fechaInicio.Date;
        DateTime finExclusivo = fechaFin.Date.AddDays(1);

        return await _context.HistorialActivos
            .AsNoTracking()
            .Include(h => h.CodigoInstitucionalNavigation)
            .Include(h => h.IdUsuarioNavigation)
            .Include(h => h.IdTipoMovimientoNavigation)
            .Where(h =>
                h.FechaMovimiento >= inicio &&
                h.FechaMovimiento < finExclusivo)
            .OrderByDescending(h => h.FechaMovimiento)
            .ToListAsync(cancellationToken);
    }

    // Registrar un nuevo movimiento o mantenimiento
    public async Task AgregarAsync(
        HistorialActivo historial,
        CancellationToken cancellationToken = default)
    {
        await _context.HistorialActivos.AddAsync(
            historial,
            cancellationToken
        );

        await _context.SaveChangesAsync(cancellationToken);
    }
}
