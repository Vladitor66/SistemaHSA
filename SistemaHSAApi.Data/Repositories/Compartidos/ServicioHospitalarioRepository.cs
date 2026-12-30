
using Microsoft.EntityFrameworkCore;

using SistemaHSAApi.Data.Data;
using SistemaHSAApi.Data.Interfaces.Compartidos;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Repositories.Compartidos;

public class ServicioHospitalarioRepository
    : IServicioHospitalarioRepository
{
    private readonly SistemaHSAContext _context;

    public ServicioHospitalarioRepository(
        SistemaHSAContext context)
    {
        _context = context;
    }

    // ==========================================
    // 1. OBTENER TODOS LOS SERVICIOS
    // ==========================================

    public async Task<IReadOnlyList<ServicioHospitalario>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken = default)
    {
        return await _context.ServicioHospitalarios
            .AsNoTracking()
            .OrderBy(s => s.NombreServicio)
            .ToListAsync(cancellationToken);
    }

    // ==========================================
    // 2. BUSCAR SERVICIO POR ID
    // ==========================================

    public async Task<ServicioHospitalario?> ObtenerPorIdAsync(
        int idServicio,
        CancellationToken cancellationToken = default)
    {
        return await _context.ServicioHospitalarios
            .AsNoTracking()
            .FirstOrDefaultAsync(
                s => s.IdServicio == idServicio,
                cancellationToken
            );
    }

    // ==========================================
    // 3. VERIFICAR SERVICIO ACTIVO
    // ==========================================

    public async Task<bool> ExisteActivoAsync(
        int idServicio,
        CancellationToken cancellationToken = default)
    {
        return await _context.ServicioHospitalarios
            .AsNoTracking()
            .AnyAsync(
                s => s.IdServicio == idServicio && s.Activo,
                cancellationToken
            );
    }

    // ==========================================
    // 4. VERIFICAR NOMBRE EXISTENTE
    // ==========================================

    public async Task<bool> ExisteNombreAsync(
        string nombreServicio,
        int? idServicioExcluir = null,
        CancellationToken cancellationToken = default)
    {
        var consulta = _context.ServicioHospitalarios
            .AsNoTracking()
            .Where(s => s.NombreServicio == nombreServicio);

        if (idServicioExcluir.HasValue)
        {
            consulta = consulta.Where(
                s => s.IdServicio != idServicioExcluir.Value
            );
        }

        return await consulta.AnyAsync(cancellationToken);
    }

    // ==========================================
    // 5. REGISTRAR SERVICIO
    // ==========================================

    public async Task AgregarAsync(
        ServicioHospitalario servicio,
        CancellationToken cancellationToken = default)
    {
        await _context.ServicioHospitalarios.AddAsync(
            servicio,
            cancellationToken
        );

        await _context.SaveChangesAsync(cancellationToken);
    }

    // ==========================================
    // 6. ACTUALIZAR SERVICIO
    // ==========================================

    public async Task ActualizarAsync(
        ServicioHospitalario servicio,
        CancellationToken cancellationToken = default)
    {
        var existente =
            await _context.ServicioHospitalarios.FindAsync(
                new object[] { servicio.IdServicio },
                cancellationToken
            );

        if (existente == null)
        {
            throw new KeyNotFoundException(
                $"No existe el servicio con ID {servicio.IdServicio}."
            );
        }

        existente.NombreServicio = servicio.NombreServicio;
        existente.Descripcion = servicio.Descripcion;

        await _context.SaveChangesAsync(cancellationToken);
    }

    // ==========================================
    // 7. CAMBIAR ESTADO DEL SERVICIO
    // ==========================================

    public async Task CambiarEstadoAsync(
        int idServicio,
        bool activo,
        CancellationToken cancellationToken = default)
    {
        var servicio =
            await _context.ServicioHospitalarios.FindAsync(
                new object[] { idServicio },
                cancellationToken
            );

        if (servicio == null)
        {
            throw new KeyNotFoundException(
                $"No existe el servicio con ID {idServicio}."
            );
        }

        servicio.Activo = activo;

        await _context.SaveChangesAsync(cancellationToken);
    }
}
