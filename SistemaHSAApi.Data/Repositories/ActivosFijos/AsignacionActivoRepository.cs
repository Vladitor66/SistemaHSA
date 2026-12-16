using Microsoft.EntityFrameworkCore;
using SistemaHSAApi.Data.Data;
using SistemaHSAApi.Data.Interfaces.ActivosFijos;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Repositories.ActivosFijos;

public class AsignacionActivoRepository : IAsignacionActivoRepository
{
    private readonly SistemaHSAContext _context;

    public AsignacionActivoRepository(SistemaHSAContext context)
    {
        _context = context;
    }

    // Obtener todas las asignaciones
    public async Task<IReadOnlyList<AsignacionActivo>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default)
    {
        return await _context.AsignacionActivos
            .AsNoTracking()
            .Include(a => a.IdPersonalNavigation)
            .Include(a => a.IdUsuarioRegistroNavigation)
            .Include(a => a.DetalleAsignacionActivos)
                .ThenInclude(d => d.CodigoInstitucionalNavigation)
            .OrderByDescending(a => a.FechaAsignacion)
            .ToListAsync(cancellationToken);
    }

    // Obtener una asignacion por identificador
    public async Task<AsignacionActivo?> ObtenerPorIdAsync(
        int idAsignacion,
        CancellationToken cancellationToken = default)
    {
        return await _context.AsignacionActivos
            .AsNoTracking()
            .Include(a => a.IdPersonalNavigation)
            .Include(a => a.IdUsuarioRegistroNavigation)
            .Include(a => a.IdUsuarioModificacionNavigation)
            .Include(a => a.DetalleAsignacionActivos)
                .ThenInclude(d => d.CodigoInstitucionalNavigation)
            .FirstOrDefaultAsync(
                a => a.IdAsignacion == idAsignacion,
                cancellationToken
            );
    }

    // Buscar una asignacion por numero
    public async Task<AsignacionActivo?> ObtenerPorNumeroAsync(
        string numeroAsignacion,
        CancellationToken cancellationToken = default)
    {
        return await _context.AsignacionActivos
            .AsNoTracking()
            .Include(a => a.IdPersonalNavigation)
            .Include(a => a.DetalleAsignacionActivos)
                .ThenInclude(d => d.CodigoInstitucionalNavigation)
            .FirstOrDefaultAsync(
                a => a.NumeroAsignacion == numeroAsignacion,
                cancellationToken
            );
    }

    // Obtener asignaciones de un trabajador
    public async Task<IReadOnlyList<AsignacionActivo>> ObtenerPorPersonalAsync(
        int idPersonal,
        CancellationToken cancellationToken = default)
    {
        return await _context.AsignacionActivos
            .AsNoTracking()
            .Include(a => a.IdPersonalNavigation)
            .Include(a => a.DetalleAsignacionActivos)
                .ThenInclude(d => d.CodigoInstitucionalNavigation)
            .Where(a => a.IdPersonal == idPersonal)
            .OrderByDescending(a => a.FechaAsignacion)
            .ToListAsync(cancellationToken);
    }

    // Verificar si existe un numero de asignacion
    public async Task<bool> ExisteNumeroAsync(
        string numeroAsignacion,
        int? idAsignacionExcluir = null,
        CancellationToken cancellationToken = default)
    {
        var consulta = _context.AsignacionActivos
            .AsNoTracking()
            .Where(a => a.NumeroAsignacion == numeroAsignacion);

        if (idAsignacionExcluir.HasValue)
        {
            consulta = consulta.Where(
                a => a.IdAsignacion != idAsignacionExcluir.Value
            );
        }

        return await consulta.AnyAsync(cancellationToken);
    }

    // Registrar una nueva asignacion
    public async Task AgregarAsync(
        AsignacionActivo asignacion,
        CancellationToken cancellationToken = default)
    {
        await _context.AsignacionActivos.AddAsync(
            asignacion,
            cancellationToken
        );

        await _context.SaveChangesAsync(cancellationToken);
    }

    // Actualizar una asignacion existente
    public async Task ActualizarAsync(
        AsignacionActivo asignacion,
        CancellationToken cancellationToken = default)
    {
        var asignacionExistente = await _context.AsignacionActivos.FindAsync(
            new object[] { asignacion.IdAsignacion },
            cancellationToken
        );

        if (asignacionExistente == null)
        {
            throw new KeyNotFoundException(
                $"No se encontro la asignacion con ID {asignacion.IdAsignacion}."
            );
        }

        asignacionExistente.NumeroAsignacion = asignacion.NumeroAsignacion;
        asignacionExistente.IdPersonal = asignacion.IdPersonal;
        asignacionExistente.FechaAsignacion = asignacion.FechaAsignacion;
        asignacionExistente.FechaActa = asignacion.FechaActa;
        asignacionExistente.NumeroActa = asignacion.NumeroActa;
        asignacionExistente.ArchivoActaPdf = asignacion.ArchivoActaPdf;
        asignacionExistente.EstadoAsignacion = asignacion.EstadoAsignacion;
        asignacionExistente.Observaciones = asignacion.Observaciones;
        asignacionExistente.FechaModificacion =
            asignacion.FechaModificacion ?? DateTime.UtcNow;
        asignacionExistente.IdUsuarioModificacion =
            asignacion.IdUsuarioModificacion;

        await _context.SaveChangesAsync(cancellationToken);
    }

    // Cambiar el estado de una asignacion
    public async Task CambiarEstadoAsync(
        int idAsignacion,
        string estado,
        CancellationToken cancellationToken = default)
    {
        var asignacion = await _context.AsignacionActivos.FindAsync(
            new object[] { idAsignacion },
            cancellationToken
        );

        if (asignacion == null)
        {
            throw new KeyNotFoundException(
                $"No se encontro la asignacion con ID {idAsignacion}."
            );
        }

        asignacion.EstadoAsignacion = estado;
        asignacion.FechaModificacion = DateTime.Now;

        await _context.SaveChangesAsync(cancellationToken);
    }
}
