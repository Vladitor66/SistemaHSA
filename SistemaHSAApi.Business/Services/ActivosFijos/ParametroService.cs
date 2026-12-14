
using SistemaHSAApi.Business.DTOs.ActivosFijos;
using SistemaHSAApi.Business.Interfaces.ActivosFijos;
using SistemaHSAApi.Data.Interfaces.ActivosFijos;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Business.Services.ActivosFijos;

public class ParametroService : IParametroService
{
    private readonly IParametroRepository _parametroRepository;

    public ParametroService(IParametroRepository parametroRepository)
    {
        _parametroRepository = parametroRepository;
    }

    // Obtener todos los parametros
    public async Task<IReadOnlyList<ParametroRespuestaDto>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken = default)
    {
        var parametros = await _parametroRepository.ObtenerTodosAsync(
            cancellationToken
        );

        return parametros.Select(MapearRespuesta).ToList();
    }

    // Buscar un parametro por identificador
    public async Task<ParametroRespuestaDto?> ObtenerPorIdAsync(
        int idParametro,
        CancellationToken cancellationToken = default)
    {
        var parametro = await _parametroRepository.ObtenerPorIdAsync(
            idParametro,
            cancellationToken
        );

        return parametro == null ? null : MapearRespuesta(parametro);
    }

    // Buscar un parametro por codigo
    public async Task<ParametroRespuestaDto?> ObtenerPorCodigoAsync(
        string codigo,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(codigo))
        {
            throw new ArgumentException(
                "El codigo del parametro es obligatorio."
            );
        }

        var parametro = await _parametroRepository.ObtenerPorCodigoAsync(
            codigo.Trim(),
            cancellationToken
        );

        return parametro == null ? null : MapearRespuesta(parametro);
    }

    // Obtener parametros principales o parametros hijos
    public async Task<IReadOnlyList<ParametroRespuestaDto>>
        ObtenerPorPadreAsync(
            int? idParametroPadre,
            CancellationToken cancellationToken = default)
    {
        if (idParametroPadre.HasValue)
        {
            var padre = await _parametroRepository.ObtenerPorIdAsync(
                idParametroPadre.Value,
                cancellationToken
            );

            if (padre == null)
            {
                throw new KeyNotFoundException(
                    $"No existe el parametro padre con ID {idParametroPadre}."
                );
            }
        }

        var parametros = await _parametroRepository.ObtenerPorPadreAsync(
            idParametroPadre,
            cancellationToken
        );

        return parametros.Select(MapearRespuesta).ToList();
    }

    // Registrar un nuevo parametro
    public async Task<ParametroRespuestaDto> CrearAsync(
        CrearParametroDto dto,
        CancellationToken cancellationToken = default)
    {
        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        string codigo = dto.Codigo.Trim();
        string nombre = dto.Nombre.Trim();

        if (string.IsNullOrWhiteSpace(codigo))
        {
            throw new ArgumentException(
                "El codigo del parametro es obligatorio."
            );
        }

        if (string.IsNullOrWhiteSpace(nombre))
        {
            throw new ArgumentException(
                "El nombre del parametro es obligatorio."
            );
        }

        // Verificar que el codigo no este duplicado
        bool existeCodigo =
            await _parametroRepository.ExisteCodigoAsync(
                codigo,
                null,
                cancellationToken
            );

        if (existeCodigo)
        {
            throw new InvalidOperationException(
                $"Ya existe un parametro con el codigo {codigo}."
            );
        }

        // Validar el parametro padre
        await ValidarPadreAsync(
            dto.IdParametroPadre,
            null,
            cancellationToken
        );

        var parametro = new Parametro
        {
            IdParametroPadre = dto.IdParametroPadre,
            Codigo = codigo,
            Nombre = nombre,
            Descripcion = string.IsNullOrWhiteSpace(dto.Descripcion)
                ? null
                : dto.Descripcion.Trim(),
            Orden = dto.Orden,
            Activo = true
        };

        await _parametroRepository.AgregarAsync(
            parametro,
            cancellationToken
        );

        return MapearRespuesta(parametro);
    }

    // Actualizar un parametro existente
    public async Task<ParametroRespuestaDto> ActualizarAsync(
        int idParametro,
        ActualizarParametroDto dto,
        CancellationToken cancellationToken = default)
    {
        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        var existente = await _parametroRepository.ObtenerPorIdAsync(
            idParametro,
            cancellationToken
        );

        if (existente == null)
        {
            throw new KeyNotFoundException(
                $"No existe el parametro con ID {idParametro}."
            );
        }

        string codigo = dto.Codigo.Trim();
        string nombre = dto.Nombre.Trim();

        if (string.IsNullOrWhiteSpace(codigo))
        {
            throw new ArgumentException(
                "El codigo del parametro es obligatorio."
            );
        }

        if (string.IsNullOrWhiteSpace(nombre))
        {
            throw new ArgumentException(
                "El nombre del parametro es obligatorio."
            );
        }

        // Comprobar que el codigo no pertenezca a otro parametro
        bool existeCodigo =
            await _parametroRepository.ExisteCodigoAsync(
                codigo,
                idParametro,
                cancellationToken
            );

        if (existeCodigo)
        {
            throw new InvalidOperationException(
                $"El codigo {codigo} ya esta registrado en otro parametro."
            );
        }

        // Validar la nueva relacion jerarquica
        await ValidarPadreAsync(
            dto.IdParametroPadre,
            idParametro,
            cancellationToken
        );

        existente.IdParametroPadre = dto.IdParametroPadre;
        existente.Codigo = codigo;
        existente.Nombre = nombre;
        existente.Descripcion = string.IsNullOrWhiteSpace(dto.Descripcion)
            ? null
            : dto.Descripcion.Trim();
        existente.Orden = dto.Orden;
        existente.Activo = dto.Activo;

        await _parametroRepository.ActualizarAsync(
            existente,
            cancellationToken
        );

        return MapearRespuesta(existente);
    }

    // Activar o desactivar un parametro
    public async Task CambiarEstadoAsync(
        int idParametro,
        bool activo,
        CancellationToken cancellationToken = default)
    {
        var parametro = await _parametroRepository.ObtenerPorIdAsync(
            idParametro,
            cancellationToken
        );

        if (parametro == null)
        {
            throw new KeyNotFoundException(
                $"No existe el parametro con ID {idParametro}."
            );
        }

        await _parametroRepository.CambiarEstadoAsync(
            idParametro,
            activo,
            cancellationToken
        );
    }

    // Validar la relacion con el parametro padre
    private async Task ValidarPadreAsync(
        int? idParametroPadre,
        int? idParametroActual,
        CancellationToken cancellationToken)
    {
        if (!idParametroPadre.HasValue)
        {
            return;
        }

        int idPadre = idParametroPadre.Value;

        if (idParametroActual.HasValue &&
            idPadre == idParametroActual.Value)
        {
            throw new InvalidOperationException(
                "Un parametro no puede ser su propio padre."
            );
        }

        var padre = await _parametroRepository.ObtenerPorIdAsync(
            idPadre,
            cancellationToken
        );

        if (padre == null)
        {
            throw new KeyNotFoundException(
                $"No existe el parametro padre con ID {idPadre}."
            );
        }

        if (!padre.Activo)
        {
            throw new InvalidOperationException(
                "No se puede asignar un parametro padre inactivo."
            );
        }

        // Evitar ciclos en la jerarquia al actualizar
        if (idParametroActual.HasValue)
        {
            var parametros =
                await _parametroRepository.ObtenerTodosAsync(
                    cancellationToken
                );

            var padresPorId = parametros.ToDictionary(
                p => p.IdParametro,
                p => p.IdParametroPadre
            );

            var visitados = new HashSet<int>();

            int? actual = idPadre;

            while (actual.HasValue && visitados.Add(actual.Value))
            {
                if (actual.Value == idParametroActual.Value)
                {
                    throw new InvalidOperationException(
                        "La operacion generaria un ciclo en la jerarquia de parametros."
                    );
                }

                if (!padresPorId.TryGetValue(
                    actual.Value,
                    out var siguiente))
                {
                    break;
                }

                actual = siguiente;
            }
        }
    }

    // Convertir entidad a DTO de respuesta
    private static ParametroRespuestaDto MapearRespuesta(
        Parametro parametro)
    {
        return new ParametroRespuestaDto
        {
            IdParametro = parametro.IdParametro,
            IdParametroPadre = parametro.IdParametroPadre,
            Codigo = parametro.Codigo,
            Nombre = parametro.Nombre,
            Descripcion = parametro.Descripcion,
            Orden = parametro.Orden,
            Activo = parametro.Activo
        };
    }
}
