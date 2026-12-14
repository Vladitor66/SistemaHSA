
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
    // BUSCAR USUARIO POR NOMBRE DE USUARIO
    // ==========================================

    public async Task<Usuario?> ObtenerPorNombreUsuarioAsync(
        string nombreUsuario,
        CancellationToken cancellationToken = default)
    {
        return await _context.Usuarios
            .AsNoTracking()
            .FirstOrDefaultAsync(
                u => u.NombreUsuario == nombreUsuario,
                cancellationToken
            );
    }
}
