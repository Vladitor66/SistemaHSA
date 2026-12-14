
using Microsoft.EntityFrameworkCore;
using SistemaHSAApi.Data.Data;
using SistemaHSAApi.Data.Interfaces.Compartidos;

namespace SistemaHSAApi.Data.Repositories.Compartidos;

public class UnitOfWork : IUnitOfWork
{
    private readonly SistemaHSAContext _context;

    public UnitOfWork(SistemaHSAContext context)
    {
        _context = context;
    }

    // Ejecutar operaciones dentro de una unica transaccion
    public async Task<T> ExecuteInTransactionAsync<T>(
        Func<CancellationToken, Task<T>> operation,
        CancellationToken cancellationToken = default)
    {
        if (operation == null)
        {
            throw new ArgumentNullException(nameof(operation));
        }

        await using var transaction =
            await _context.Database.BeginTransactionAsync(
                cancellationToken
            );

        try
        {
            // Ejecutar todas las operaciones
            T resultado = await operation(cancellationToken);

            // Confirmar la transaccion
            await transaction.CommitAsync(cancellationToken);

            return resultado;
        }
        catch
        {
            // Revertir todos los cambios si ocurre un error
            await transaction.RollbackAsync(
                CancellationToken.None
            );

            throw;
        }
    }
}
