
using System;
using System.Threading;
using System.Threading.Tasks;

namespace SistemaHSAApi.Data.Interfaces.Compartidos;

public interface IUnitOfWork
{
    Task<T> ExecuteInTransactionAsync<T>(
        Func<CancellationToken, Task<T>> operation,
        CancellationToken cancellationToken = default
    );
}
