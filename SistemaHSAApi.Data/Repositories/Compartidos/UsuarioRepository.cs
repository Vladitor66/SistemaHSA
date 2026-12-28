
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

using Microsoft.EntityFrameworkCore;

using SistemaHSAApi.Data.Data;
using SistemaHSAApi.Data.Interfaces.Compartidos;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Repositories.Compartidos;

public class UsuarioRepository : IUsuarioRepository
{
    private readonly SistemaHSAContext _context;

    public UsuarioRepository(SistemaHSAContext context)
    {
        _context = context;
    }

    // ==========================================
    // 1. BUSCAR USUARIO POR NOMBRE
    // ==========================================

    public async Task<Usuario?> ObtenerPorNombreUsuarioAsync(
        string nombreUsuario,
        CancellationToken cancellationToken = default)
    {
        return await _context.Usuarios
            .AsNoTracking()
            .Include(u => u.IdPersonalNavigation)
            .FirstOrDefaultAsync(
                u => u.NombreUsuario == nombreUsuario,
                cancellationToken
            );
    }

    // ==========================================
    // 2. OBTENER TODOS LOS USUARIOS
    // ==========================================

    public async Task<IReadOnlyList<Usuario>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default)
    {
        return await _context.Usuarios
            .AsNoTracking()
            .Include(u => u.IdPersonalNavigation)
            .OrderBy(u => u.IdPersonalNavigation.Apellidos)
            .ThenBy(u => u.IdPersonalNavigation.Nombres)
            .ToListAsync(cancellationToken);
    }

    // ==========================================
    // 3. OBTENER USUARIO POR ID
    // ==========================================

    public async Task<Usuario?> ObtenerPorIdAsync(
        int idUsuario,
        CancellationToken cancellationToken = default)
    {
        return await _context.Usuarios
            .AsNoTracking()
            .Include(u => u.IdPersonalNavigation)
            .FirstOrDefaultAsync(
                u => u.IdUsuario == idUsuario,
                cancellationToken
            );
    }

    // ==========================================
    // 4. PERSONAL ACTIVO SIN CUENTA
    // ==========================================

    public async Task<IReadOnlyList<Personal>>
        ObtenerPersonalSinCuentaAsync(
            CancellationToken cancellationToken = default)
    {
        return await _context.Personals
            .AsNoTracking()
            .Where(p =>
                p.Estado != null &&
                p.Estado.ToUpper() == "ACTIVO" &&
                !_context.Usuarios.Any(
                    u => u.IdPersonal == p.IdPersonal
                )
            )
            .OrderBy(p => p.Apellidos)
            .ThenBy(p => p.Nombres)
            .ToListAsync(cancellationToken);
    }

    // ==========================================
    // 5. VERIFICAR NOMBRE DE USUARIO
    // ==========================================

    public async Task<bool> ExisteNombreUsuarioAsync(
        string nombreUsuario,
        int? idUsuarioExcluir = null,
        CancellationToken cancellationToken = default)
    {
        var consulta = _context.Usuarios
            .AsNoTracking()
            .Where(u => u.NombreUsuario == nombreUsuario);

        if (idUsuarioExcluir.HasValue)
        {
            consulta = consulta.Where(
                u => u.IdUsuario != idUsuarioExcluir.Value
            );
        }

        return await consulta.AnyAsync(cancellationToken);
    }

    // ==========================================
    // 6. VERIFICAR CUENTA POR PERSONAL
    // ==========================================

    public async Task<bool> ExisteCuentaParaPersonalAsync(
        int idPersonal,
        CancellationToken cancellationToken = default)
    {
        return await _context.Usuarios
            .AsNoTracking()
            .AnyAsync(
                u => u.IdPersonal == idPersonal,
                cancellationToken
            );
    }

    // ==========================================
    // 7. CONTAR ADMINISTRADORES ACTIVOS
    // ==========================================

    public async Task<int> ContarAdministradoresActivosAsync(
        CancellationToken cancellationToken = default)
    {
        return await _context.Usuarios
            .AsNoTracking()
            .CountAsync(
                u => u.Activo && u.Rol == "ADMINISTRADOR",
                cancellationToken
            );
    }

    // ==========================================
    // 8. REGISTRAR USUARIO
    // ==========================================

    public async Task AgregarAsync(
        Usuario usuario,
        CancellationToken cancellationToken = default)
    {
        await _context.Usuarios.AddAsync(
            usuario,
            cancellationToken
        );

        await _context.SaveChangesAsync(cancellationToken);
    }

    // ==========================================
    // 9. ACTUALIZAR USUARIO
    // ==========================================

    public async Task ActualizarAsync(
        Usuario usuario,
        CancellationToken cancellationToken = default)
    {
        var existente = await _context.Usuarios.FindAsync(
            new object[] { usuario.IdUsuario },
            cancellationToken
        );

        if (existente == null)
        {
            throw new KeyNotFoundException(
                $"No existe el usuario con ID {usuario.IdUsuario}."
            );
        }

        existente.Rol = usuario.Rol;
        existente.Activo = usuario.Activo;
        existente.ClaveHash = usuario.ClaveHash;

        await _context.SaveChangesAsync(cancellationToken);
    }
}
