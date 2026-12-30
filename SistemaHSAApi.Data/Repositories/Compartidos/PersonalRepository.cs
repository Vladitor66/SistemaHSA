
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

public class PersonalRepository : IPersonalRepository
{
    private readonly SistemaHSAContext _context;

    public PersonalRepository(
        SistemaHSAContext context)
    {
        _context = context;
    }

    // ==========================================
    // 1. OBTENER TODO EL PERSONAL
    // ==========================================

    public async Task<IReadOnlyList<Personal>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default)
    {
        return await _context.Personals
            .AsNoTracking()
            .Include(p => p.IdServicioNavigation)
            .Include(p => p.Usuario)
            .OrderBy(p => p.Apellidos)
            .ThenBy(p => p.Nombres)
            .ThenBy(p => p.IdPersonal)
            .ToListAsync(cancellationToken);
    }

    // ==========================================
    // 2. BUSCAR PERSONAL POR ID
    // ==========================================

    public async Task<Personal?> ObtenerPorIdAsync(
        int idPersonal,
        CancellationToken cancellationToken = default)
    {
        return await _context.Personals
            .AsNoTracking()
            .Include(p => p.IdServicioNavigation)
            .Include(p => p.Usuario)
            .FirstOrDefaultAsync(
                p => p.IdPersonal == idPersonal,
                cancellationToken
            );
    }

    // ==========================================
    // 3. VERIFICAR CI DUPLICADO
    // ==========================================

    public async Task<bool> ExisteCiAsync(
        string ci,
        int? idPersonalExcluir = null,
        CancellationToken cancellationToken = default)
    {
        var consulta = _context.Personals
            .AsNoTracking()
            .Where(p => p.Ci == ci);

        if (idPersonalExcluir.HasValue)
        {
            consulta = consulta.Where(
                p => p.IdPersonal != idPersonalExcluir.Value
            );
        }

        return await consulta.AnyAsync(cancellationToken);
    }

    // ==========================================
    // 4. VERIFICAR CODIGO BIOMETRICO
    // ==========================================

    public async Task<bool> ExisteCodigoBiometricoAsync(
        string codigoBiometrico,
        int? idPersonalExcluir = null,
        CancellationToken cancellationToken = default)
    {
        var consulta = _context.Personals
            .AsNoTracking()
            .Where(
                p => p.CodigoBiometrico == codigoBiometrico
            );

        if (idPersonalExcluir.HasValue)
        {
            consulta = consulta.Where(
                p => p.IdPersonal != idPersonalExcluir.Value
            );
        }

        return await consulta.AnyAsync(cancellationToken);
    }

    // ==========================================
    // 5. REGISTRAR PERSONAL
    // ==========================================

    public async Task AgregarAsync(
        Personal personal,
        CancellationToken cancellationToken = default)
    {
        await _context.Personals.AddAsync(
            personal,
            cancellationToken
        );

        await _context.SaveChangesAsync(cancellationToken);
    }

    // ==========================================
    // 6. ACTUALIZAR PERSONAL
    // ==========================================

    public async Task ActualizarAsync(
        Personal personal,
        CancellationToken cancellationToken = default)
    {
        var existente =
            await _context.Personals.FindAsync(
                new object[] { personal.IdPersonal },
                cancellationToken
            );

        if (existente == null)
        {
            throw new KeyNotFoundException(
                $"No se encontró el trabajador con ID {personal.IdPersonal}."
            );
        }

        existente.Ci = personal.Ci;

        existente.Nombres = personal.Nombres;

        existente.Apellidos = personal.Apellidos;

        existente.Cargo = personal.Cargo;

        existente.Especialidad = personal.Especialidad;

        existente.IdServicio = personal.IdServicio;

        existente.CodigoBiometrico = personal.CodigoBiometrico;

        await _context.SaveChangesAsync(cancellationToken);
    }

    // ==========================================
    // 7. CAMBIAR ESTADO DEL PERSONAL
    // ==========================================

    public async Task CambiarEstadoAsync(
        int idPersonal,
        string estado,
        CancellationToken cancellationToken = default)
    {
        var personal =
            await _context.Personals.FindAsync(
                new object[] { idPersonal },
                cancellationToken
            );

        if (personal == null)
        {
            throw new KeyNotFoundException(
                $"No existe el trabajador con ID {idPersonal}."
            );
        }

        personal.Estado = estado;

        await _context.SaveChangesAsync(cancellationToken);
    }
}
