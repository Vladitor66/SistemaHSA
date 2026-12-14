
using Microsoft.EntityFrameworkCore;
using SistemaHSAApi.Data.Data;
using SistemaHSAApi.Data.Interfaces.ActivosFijos;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Repositories.ActivosFijos;

public class UbicacionRepository : IUbicacionRepository
{
    private readonly SistemaHSAContext _context;

    public UbicacionRepository(SistemaHSAContext context)
    {
        _context = context;
    }

    // Obtener todas las ubicaciones con su area y servicio
    public async Task<IReadOnlyList<Ubicacion>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default)
    {
        return await _context.Ubicacions
            .AsNoTracking()
            .Include(u => u.IdAreaNavigation)
                .ThenInclude(a => a.IdServicioNavigation)
            .OrderBy(u => u.NombreUbicacion)
            .ToListAsync(cancellationToken);
    }

    // Obtener solamente las ubicaciones activas
    public async Task<IReadOnlyList<Ubicacion>> ObtenerActivosAsync(
        CancellationToken cancellationToken = default)
    {
        return await _context.Ubicacions
            .AsNoTracking()
            .Include(u => u.IdAreaNavigation)
                .ThenInclude(a => a.IdServicioNavigation)
            .Where(u => u.Activo)
            .OrderBy(u => u.NombreUbicacion)
            .ToListAsync(cancellationToken);
    }

    // Buscar una ubicacion por identificador
    public async Task<Ubicacion?> ObtenerPorIdAsync(
        int idUbicacion,
        CancellationToken cancellationToken = default)
    {
        return await _context.Ubicacions
            .AsNoTracking()
            .Include(u => u.IdAreaNavigation)
                .ThenInclude(a => a.IdServicioNavigation)
            .FirstOrDefaultAsync(
                u => u.IdUbicacion == idUbicacion,
                cancellationToken
            );
    }

    // Buscar una ubicacion por codigo
    public async Task<Ubicacion?> ObtenerPorCodigoAsync(
        string codigoUbicacion,
        CancellationToken cancellationToken = default)
    {
        return await _context.Ubicacions
            .AsNoTracking()
            .Include(u => u.IdAreaNavigation)
                .ThenInclude(a => a.IdServicioNavigation)
            .FirstOrDefaultAsync(
                u => u.CodigoUbicacion == codigoUbicacion,
                cancellationToken
            );
    }

    // Obtener ubicaciones por area
    public async Task<IReadOnlyList<Ubicacion>> ObtenerPorAreaAsync(
        int idArea,
        CancellationToken cancellationToken = default)
    {
        return await _context.Ubicacions
            .AsNoTracking()
            .Include(u => u.IdAreaNavigation)
                .ThenInclude(a => a.IdServicioNavigation)
            .Where(u => u.IdArea == idArea)
            .OrderBy(u => u.NombreUbicacion)
            .ToListAsync(cancellationToken);
    }

    // Verificar si existe un codigo de ubicacion
    public async Task<bool> ExisteCodigoAsync(
        string codigoUbicacion,
        int? idUbicacionExcluir = null,
        CancellationToken cancellationToken = default)
    {
        var consulta = _context.Ubicacions
            .AsNoTracking()
            .Where(u => u.CodigoUbicacion == codigoUbicacion);

        if (idUbicacionExcluir.HasValue)
        {
            consulta = consulta.Where(
                u => u.IdUbicacion != idUbicacionExcluir.Value
            );
        }

        return await consulta.AnyAsync(cancellationToken);
    }

    // Registrar una nueva ubicacion
    public async Task AgregarAsync(
        Ubicacion ubicacion,
        CancellationToken cancellationToken = default)
    {
        await _context.Ubicacions.AddAsync(
            ubicacion,
            cancellationToken
        );

        await _context.SaveChangesAsync(cancellationToken);
    }

    // Actualizar una ubicacion existente
    public async Task ActualizarAsync(
        Ubicacion ubicacion,
        CancellationToken cancellationToken = default)
    {
        var ubicacionExistente = await _context.Ubicacions.FindAsync(
            new object[] { ubicacion.IdUbicacion },
            cancellationToken
        );

        if (ubicacionExistente == null)
        {
            throw new KeyNotFoundException(
                $"No se encontro la ubicacion con ID {ubicacion.IdUbicacion}."
            );
        }

        ubicacionExistente.IdArea = ubicacion.IdArea;
        ubicacionExistente.CodigoUbicacion = ubicacion.CodigoUbicacion;
        ubicacionExistente.NombreUbicacion = ubicacion.NombreUbicacion;
        ubicacionExistente.Descripcion = ubicacion.Descripcion;
        ubicacionExistente.Activo = ubicacion.Activo;
        ubicacionExistente.FechaModificacion = DateTime.Now;
        ubicacionExistente.IdUsuarioModificacion =
            ubicacion.IdUsuarioModificacion;

        await _context.SaveChangesAsync(cancellationToken);
    }

    // Activar o desactivar una ubicacion
    public async Task CambiarEstadoAsync(
        int idUbicacion,
        bool activo,
        CancellationToken cancellationToken = default)
    {
        var ubicacion = await _context.Ubicacions.FindAsync(
            new object[] { idUbicacion },
            cancellationToken
        );

        if (ubicacion == null)
        {
            throw new KeyNotFoundException(
                $"No se encontro la ubicacion con ID {idUbicacion}."
            );
        }

        ubicacion.Activo = activo;
        ubicacion.FechaModificacion = DateTime.Now;

        await _context.SaveChangesAsync(cancellationToken);
    }
}
