
using Microsoft.EntityFrameworkCore;
using SistemaHSAApi.Data.Data;
using SistemaHSAApi.Data.Interfaces.ActivosFijos;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Repositories.ActivosFijos;

public class AreaRepository : IAreaRepository
{
    private readonly SistemaHSAContext _context;

    public AreaRepository(SistemaHSAContext context)
    {
        _context = context;
    }

    // Obtener todas las areas
    public async Task<IReadOnlyList<Area>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default)
    {
        return await _context.Areas
            .AsNoTracking()
            .Include(a => a.IdServicioNavigation)
            .OrderBy(a => a.NombreArea)
            .ToListAsync(cancellationToken);
    }

    // Obtener solamente las areas activas
    public async Task<IReadOnlyList<Area>> ObtenerActivosAsync(
        CancellationToken cancellationToken = default)
    {
        return await _context.Areas
            .AsNoTracking()
            .Include(a => a.IdServicioNavigation)
            .Where(a => a.Activo)
            .OrderBy(a => a.NombreArea)
            .ToListAsync(cancellationToken);
    }

    // Buscar un area por identificador
    public async Task<Area?> ObtenerPorIdAsync(
        int idArea,
        CancellationToken cancellationToken = default)
    {
        return await _context.Areas
            .AsNoTracking()
            .Include(a => a.IdServicioNavigation)
            .FirstOrDefaultAsync(
                a => a.IdArea == idArea,
                cancellationToken
            );
    }

    // Obtener areas por servicio hospitalario
    public async Task<IReadOnlyList<Area>> ObtenerPorServicioAsync(
        int idServicio,
        CancellationToken cancellationToken = default)
    {
        return await _context.Areas
            .AsNoTracking()
            .Include(a => a.IdServicioNavigation)
            .Where(a => a.IdServicio == idServicio)
            .OrderBy(a => a.NombreArea)
            .ToListAsync(cancellationToken);
    }

    // Verificar si existe un area
    public async Task<bool> ExisteAsync(
        int idArea,
        CancellationToken cancellationToken = default)
    {
        return await _context.Areas
            .AnyAsync(
                a => a.IdArea == idArea,
                cancellationToken
            );
    }

    // Registrar una nueva area
    public async Task AgregarAsync(
        Area area,
        CancellationToken cancellationToken = default)
    {
        await _context.Areas.AddAsync(
            area,
            cancellationToken
        );

        await _context.SaveChangesAsync(cancellationToken);
    }

    // Actualizar un area existente
    public async Task ActualizarAsync(
        Area area,
        CancellationToken cancellationToken = default)
    {
        var areaExistente = await _context.Areas.FindAsync(
            new object[] { area.IdArea },
            cancellationToken
        );

        if (areaExistente == null)
        {
            throw new KeyNotFoundException(
                $"No se encontro el area con ID {area.IdArea}."
            );
        }

        areaExistente.IdServicio = area.IdServicio;
        areaExistente.NombreArea = area.NombreArea;
        areaExistente.Descripcion = area.Descripcion;
        areaExistente.Activo = area.Activo;
        areaExistente.FechaModificacion = DateTime.Now;
        areaExistente.IdUsuarioModificacion = area.IdUsuarioModificacion;

        await _context.SaveChangesAsync(cancellationToken);
    }

    // Activar o desactivar un area
    public async Task CambiarEstadoAsync(
        int idArea,
        bool activo,
        CancellationToken cancellationToken = default)
    {
        var area = await _context.Areas.FindAsync(
            new object[] { idArea },
            cancellationToken
        );

        if (area == null)
        {
            throw new KeyNotFoundException(
                $"No se encontro el area con ID {idArea}."
            );
        }

        area.Activo = activo;
        area.FechaModificacion = DateTime.Now;

        await _context.SaveChangesAsync(cancellationToken);
    }
}
