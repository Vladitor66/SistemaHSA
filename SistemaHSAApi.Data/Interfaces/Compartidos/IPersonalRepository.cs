
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Data.Interfaces.Compartidos;

public interface IPersonalRepository
{
    // ==========================================
    // 1. OBTENER TODO EL PERSONAL
    // ==========================================

    Task<IReadOnlyList<Personal>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    // ==========================================
    // 2. BUSCAR PERSONAL POR ID
    // ==========================================

    Task<Personal?> ObtenerPorIdAsync(
        int idPersonal,
        CancellationToken cancellationToken = default
    );

    // ==========================================
    // 3. VERIFICAR CI
    // ==========================================

    Task<bool> ExisteCiAsync(
        string ci,
        int? idPersonalExcluir = null,
        CancellationToken cancellationToken = default
    );

    // ==========================================
    // 4. VERIFICAR CODIGO BIOMETRICO
    // ==========================================

    Task<bool> ExisteCodigoBiometricoAsync(
        string codigoBiometrico,
        int? idPersonalExcluir = null,
        CancellationToken cancellationToken = default
    );

    // ==========================================
    // 5. REGISTRAR PERSONAL
    // ==========================================

    Task AgregarAsync(
        Personal personal,
        CancellationToken cancellationToken = default
    );

    // ==========================================
    // 6. ACTUALIZAR PERSONAL
    // ==========================================

    Task ActualizarAsync(
        Personal personal,
        CancellationToken cancellationToken = default
    );

    // ==========================================
    // 7. CAMBIAR ESTADO
    // ==========================================

    Task CambiarEstadoAsync(
        int idPersonal,
        string estado,
        CancellationToken cancellationToken = default
    );
}
