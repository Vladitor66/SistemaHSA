
using Microsoft.EntityFrameworkCore;
using SistemaHSAApi.Data.Data;
using SistemaHSAApi.Data.Interfaces.ActivosFijos;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Repositories.ActivosFijos;

public class AuditoriaModificacionRepository
    : IAuditoriaModificacionRepository
{
    private readonly SistemaHSAContext _context;

    public AuditoriaModificacionRepository(
        SistemaHSAContext context)
    {
        _context = context;
    }

    // Obtener todos los registros de auditoria
    public async Task<IReadOnlyList<AuditoriaModificacion>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken = default)
    {
        return await _context.AuditoriaModificacions
            .AsNoTracking()
            .Include(a => a.IdUsuarioNavigation)
            .OrderByDescending(a => a.FechaModificacion)
            .ToListAsync(cancellationToken);
    }

    // Buscar un registro por identificador
    public async Task<AuditoriaModificacion?> ObtenerPorIdAsync(
        int idModificacion,
        CancellationToken cancellationToken = default)
    {
        return await _context.AuditoriaModificacions
            .AsNoTracking()
            .Include(a => a.IdUsuarioNavigation)
            .FirstOrDefaultAsync(
                a => a.IdModificacion == idModificacion,
                cancellationToken
            );
    }

    // Consultar modificaciones realizadas por un usuario
    public async Task<IReadOnlyList<AuditoriaModificacion>>
        ObtenerPorUsuarioAsync(
            int idUsuario,
            CancellationToken cancellationToken = default)
    {
        return await _context.AuditoriaModificacions
            .AsNoTracking()
            .Include(a => a.IdUsuarioNavigation)
            .Where(a => a.IdUsuario == idUsuario)
            .OrderByDescending(a => a.FechaModificacion)
            .ToListAsync(cancellationToken);
    }

    // Consultar modificaciones de una tabla
    public async Task<IReadOnlyList<AuditoriaModificacion>>
        ObtenerPorTablaAsync(
            string nombreTabla,
            CancellationToken cancellationToken = default)
    {
        return await _context.AuditoriaModificacions
            .AsNoTracking()
            .Include(a => a.IdUsuarioNavigation)
            .Where(a => a.NombreTabla == nombreTabla)
            .OrderByDescending(a => a.FechaModificacion)
            .ToListAsync(cancellationToken);
    }

    // Consultar auditoria dentro de un periodo
    public async Task<IReadOnlyList<AuditoriaModificacion>>
        ObtenerPorPeriodoAsync(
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

        return await _context.AuditoriaModificacions
            .AsNoTracking()
            .Include(a => a.IdUsuarioNavigation)
            .Where(a =>
                a.FechaModificacion >= inicio &&
                a.FechaModificacion < finExclusivo)
            .OrderByDescending(a => a.FechaModificacion)
            .ToListAsync(cancellationToken);
    }

    // Registrar un nuevo evento de auditoria
    public async Task AgregarAsync(
        AuditoriaModificacion modificacion,
        CancellationToken cancellationToken = default)
    {
        await _context.AuditoriaModificacions.AddAsync(
            modificacion,
            cancellationToken
        );

        await _context.SaveChangesAsync(cancellationToken);
    }
}
