
using Microsoft.EntityFrameworkCore;
using SistemaHSAApi.Data.Data;
using SistemaHSAApi.Data.Interfaces.ActivosFijos;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Repositories.ActivosFijos;

public class DetalleAsignacionActivoRepository
    : IDetalleAsignacionActivoRepository
{
    private readonly SistemaHSAContext _context;

    private const string EstadoEntregado = "DET_ENTREGADO";
    private const string EstadoDevuelto = "DET_DEVUELTO";

    public DetalleAsignacionActivoRepository(
        SistemaHSAContext context)
    {
        _context = context;
    }

    // Obtener todos los detalles
    public async Task<IReadOnlyList<DetalleAsignacionActivo>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken = default)
    {
        return await _context.DetalleAsignacionActivos
            .AsNoTracking()
            .Include(d => d.CodigoInstitucionalNavigation)
            .Include(d => d.IdAsignacionNavigation)
                .ThenInclude(a => a.IdPersonalNavigation)
            .OrderByDescending(
                d => d.IdAsignacionNavigation.FechaAsignacion)
            .ToListAsync(cancellationToken);
    }

    // Buscar detalle por identificador
    public async Task<DetalleAsignacionActivo?> ObtenerPorIdAsync(
        int idDetalleAsignacion,
        CancellationToken cancellationToken = default)
    {
        return await _context.DetalleAsignacionActivos
            .AsNoTracking()
            .Include(d => d.CodigoInstitucionalNavigation)
            .Include(d => d.IdAsignacionNavigation)
                .ThenInclude(a => a.IdPersonalNavigation)
            .Include(d => d.IdUsuarioDevolucionNavigation)
            .FirstOrDefaultAsync(
                d => d.IdDetalleAsignacion == idDetalleAsignacion,
                cancellationToken
            );
    }

    // Obtener detalles por asignacion
    public async Task<IReadOnlyList<DetalleAsignacionActivo>>
        ObtenerPorAsignacionAsync(
            int idAsignacion,
            CancellationToken cancellationToken = default)
    {
        return await _context.DetalleAsignacionActivos
            .AsNoTracking()
            .Include(d => d.CodigoInstitucionalNavigation)
            .Where(d => d.IdAsignacion == idAsignacion)
            .OrderBy(d => d.CodigoInstitucional)
            .ToListAsync(cancellationToken);
    }

    // Obtener historial de asignaciones de un activo
    public async Task<IReadOnlyList<DetalleAsignacionActivo>>
        ObtenerPorActivoAsync(
            string codigoInstitucional,
            CancellationToken cancellationToken = default)
    {
        return await _context.DetalleAsignacionActivos
            .AsNoTracking()
            .Include(d => d.IdAsignacionNavigation)
                .ThenInclude(a => a.IdPersonalNavigation)
            .Where(d => d.CodigoInstitucional == codigoInstitucional)
            .OrderByDescending(
                d => d.IdAsignacionNavigation.FechaAsignacion)
            .ToListAsync(cancellationToken);
    }

    // Obtener activos actualmente entregados
    public async Task<IReadOnlyList<DetalleAsignacionActivo>>
        ObtenerEntregadosAsync(
            CancellationToken cancellationToken = default)
    {
        return await _context.DetalleAsignacionActivos
            .AsNoTracking()
            .Include(d => d.CodigoInstitucionalNavigation)
            .Include(d => d.IdAsignacionNavigation)
                .ThenInclude(a => a.IdPersonalNavigation)
            .Where(d =>
                d.EstadoDetalle == EstadoEntregado &&
                d.FechaDevolucion == null)
            .OrderBy(d => d.CodigoInstitucional)
            .ToListAsync(cancellationToken);
    }

    // Verificar custodia vigente
    public async Task<bool> TieneCustodiaVigenteAsync(
        string codigoInstitucional,
        CancellationToken cancellationToken = default)
    {
        return await _context.DetalleAsignacionActivos
            .AnyAsync(
                d =>
                    d.CodigoInstitucional == codigoInstitucional &&
                    d.EstadoDetalle == EstadoEntregado &&
                    d.FechaDevolucion == null,
                cancellationToken
            );
    }

    // Registrar un detalle
    public async Task AgregarAsync(
        DetalleAsignacionActivo detalle,
        CancellationToken cancellationToken = default)
    {
        if (detalle.EstadoDetalle == EstadoEntregado &&
            detalle.FechaDevolucion == null)
        {
            bool tieneCustodia = await TieneCustodiaVigenteAsync(
                detalle.CodigoInstitucional,
                cancellationToken
            );

            if (tieneCustodia)
            {
                throw new InvalidOperationException(
                    $"El activo {detalle.CodigoInstitucional} ya tiene una custodia vigente."
                );
            }
        }

        await _context.DetalleAsignacionActivos.AddAsync(
            detalle,
            cancellationToken
        );

        await _context.SaveChangesAsync(cancellationToken);
    }

    // Actualizar un detalle
    public async Task ActualizarAsync(
        DetalleAsignacionActivo detalle,
        CancellationToken cancellationToken = default)
    {
        var existente =
            await _context.DetalleAsignacionActivos.FindAsync(
                new object[] { detalle.IdDetalleAsignacion },
                cancellationToken
            );

        if (existente == null)
        {
            throw new KeyNotFoundException(
                $"No se encontro el detalle con ID {detalle.IdDetalleAsignacion}."
            );
        }

        existente.IdAsignacion = detalle.IdAsignacion;
        existente.CodigoInstitucional = detalle.CodigoInstitucional;
        existente.FechaDevolucionPrevista =
            detalle.FechaDevolucionPrevista;
        existente.FechaDevolucion = detalle.FechaDevolucion;
        existente.IdUsuarioDevolucion = detalle.IdUsuarioDevolucion;
        existente.IdUsuarioRegistro = detalle.IdUsuarioRegistro;
        existente.EstadoDetalle = detalle.EstadoDetalle;
        existente.Observaciones = detalle.Observaciones;
        existente.IdUsuarioModificacion =
            detalle.IdUsuarioModificacion;
        existente.FechaModificacion = DateTime.Now;

        await _context.SaveChangesAsync(cancellationToken);
    }

    // Registrar devolucion individual
    public async Task RegistrarDevolucionAsync(
        int idDetalleAsignacion,
        int idUsuarioDevolucion,
        DateTime fechaDevolucion,
        CancellationToken cancellationToken = default)
    {
        var detalle =
            await _context.DetalleAsignacionActivos.FindAsync(
                new object[] { idDetalleAsignacion },
                cancellationToken
            );

        if (detalle == null)
        {
            throw new KeyNotFoundException(
                $"No existe el detalle con ID {idDetalleAsignacion}."
            );
        }

        if (detalle.EstadoDetalle != EstadoEntregado ||
            detalle.FechaDevolucion.HasValue)
        {
            throw new InvalidOperationException(
                "El activo ya fue devuelto o no se encuentra entregado."
            );
        }

        if (idUsuarioDevolucion <= 0)
        {
            throw new ArgumentException(
                "El usuario que recibe la devolucion no es valido."
            );
        }

        if (fechaDevolucion == default)
        {
            throw new ArgumentException(
                "La fecha de devolucion es obligatoria."
            );
        }

        detalle.FechaDevolucion = fechaDevolucion;
        detalle.IdUsuarioDevolucion = idUsuarioDevolucion;
        detalle.EstadoDetalle = EstadoDevuelto;
        detalle.FechaModificacion = DateTime.Now;
        detalle.IdUsuarioModificacion = idUsuarioDevolucion;

        await _context.SaveChangesAsync(cancellationToken);
    }
}
