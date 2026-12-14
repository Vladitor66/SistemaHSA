
using Microsoft.EntityFrameworkCore;

using SistemaHSAApi.Data.Data;
using SistemaHSAApi.Data.Interfaces.Compartidos;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Repositories.Compartidos;

public class PersonalRepository : IPersonalRepository
{
    private readonly SistemaHSAContext _context;

    public PersonalRepository(SistemaHSAContext context)
    {
        _context = context;
    }

    // Buscar trabajador por identificador
    public async Task<Personal?> ObtenerPorIdAsync(
        int idPersonal,
        CancellationToken cancellationToken = default)
    {
        return await _context.Personals
            .AsNoTracking()
            .FirstOrDefaultAsync(
                p => p.IdPersonal == idPersonal,
                cancellationToken
            );
    }
}
