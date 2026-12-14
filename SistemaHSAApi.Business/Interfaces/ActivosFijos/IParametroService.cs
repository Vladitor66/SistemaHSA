
using SistemaHSAApi.Business.DTOs.ActivosFijos;

namespace SistemaHSAApi.Business.Interfaces.ActivosFijos;

public interface IParametroService
{
    // Obtener todos los parametros
    Task<IReadOnlyList<ParametroRespuestaDto>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default
    );

    // Buscar un parametro por identificador
    Task<ParametroRespuestaDto?> ObtenerPorIdAsync(
        int idParametro,
        CancellationToken cancellationToken = default
    );

    // Buscar un parametro por codigo
    Task<ParametroRespuestaDto?> ObtenerPorCodigoAsync(
        string codigo,
        CancellationToken cancellationToken = default
    );

    // Obtener parametros principales o parametros hijos
    Task<IReadOnlyList<ParametroRespuestaDto>> ObtenerPorPadreAsync(
        int? idParametroPadre,
        CancellationToken cancellationToken = default
    );

    // Registrar un nuevo parametro
    Task<ParametroRespuestaDto> CrearAsync(
        CrearParametroDto dto,
        CancellationToken cancellationToken = default
    );

    // Actualizar un parametro existente
    Task<ParametroRespuestaDto> ActualizarAsync(
        int idParametro,
        ActualizarParametroDto dto,
        CancellationToken cancellationToken = default
    );

    // Activar o desactivar un parametro
    Task CambiarEstadoAsync(
        int idParametro,
        bool activo,
        CancellationToken cancellationToken = default
    );
}
