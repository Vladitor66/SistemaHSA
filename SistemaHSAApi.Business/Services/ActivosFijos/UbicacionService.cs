
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

using SistemaHSAApi.Business.DTOs.ActivosFijos;
using SistemaHSAApi.Business.Interfaces.ActivosFijos;

using SistemaHSAApi.Data.Interfaces.ActivosFijos;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Business.Services.ActivosFijos;

public class UbicacionService : IUbicacionService
{
    private readonly IUbicacionRepository _ubicacionRepository;
    private readonly IAreaRepository _areaRepository;
    private readonly IActivoFijoRepository _activoFijoRepository;

    public UbicacionService(
        IUbicacionRepository ubicacionRepository,
        IAreaRepository areaRepository,
        IActivoFijoRepository activoFijoRepository)
    {
        _ubicacionRepository = ubicacionRepository;
        _areaRepository = areaRepository;
        _activoFijoRepository = activoFijoRepository;
    }

    // ==========================================
    // 1. OBTENER TODAS LAS UBICACIONES
    // ==========================================

    public async Task<IReadOnlyList<UbicacionRespuestaDto>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken = default)
    {
        var ubicaciones =
            await _ubicacionRepository.ObtenerTodosAsync(
                cancellationToken);

        return ubicaciones.Select(MapearRespuesta).ToList();
    }

    // ==========================================
    // 2. OBTENER SOLAMENTE UBICACIONES ACTIVAS
    // ==========================================

    public async Task<IReadOnlyList<UbicacionRespuestaDto>>
        ObtenerActivosAsync(
            CancellationToken cancellationToken = default)
    {
        var ubicaciones =
            await _ubicacionRepository.ObtenerActivosAsync(
                cancellationToken);

        return ubicaciones.Select(MapearRespuesta).ToList();
    }

    // ==========================================
    // 3. BUSCAR UBICACION POR ID
    // ==========================================

    public async Task<UbicacionRespuestaDto?> ObtenerPorIdAsync(
        int idUbicacion,
        CancellationToken cancellationToken = default)
    {
        var ubicacion =
            await _ubicacionRepository.ObtenerPorIdAsync(
                idUbicacion,
                cancellationToken);

        return ubicacion == null
            ? null
            : MapearRespuesta(ubicacion);
    }

    // ==========================================
    // 4. BUSCAR UBICACION POR CODIGO
    // ==========================================

    public async Task<UbicacionRespuestaDto?> ObtenerPorCodigoAsync(
        string codigoUbicacion,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(codigoUbicacion))
        {
            throw new ArgumentException(
                "El codigo de ubicacion es obligatorio.");
        }

        var ubicacion =
            await _ubicacionRepository.ObtenerPorCodigoAsync(
                codigoUbicacion.Trim(),
                cancellationToken);

        return ubicacion == null
            ? null
            : MapearRespuesta(ubicacion);
    }

    // ==========================================
    // 5. OBTENER UBICACIONES POR AREA
    // ==========================================

    public async Task<IReadOnlyList<UbicacionRespuestaDto>>
        ObtenerPorAreaAsync(
            int idArea,
            CancellationToken cancellationToken = default)
    {
        if (idArea <= 0)
        {
            throw new ArgumentException(
                "El identificador del area no es valido.");
        }

        var area = await _areaRepository.ObtenerPorIdAsync(
            idArea,
            cancellationToken);

        if (area == null)
        {
            throw new KeyNotFoundException(
                $"No existe el area con ID {idArea}.");
        }

        var ubicaciones =
            await _ubicacionRepository.ObtenerPorAreaAsync(
                idArea,
                cancellationToken);

        return ubicaciones.Select(MapearRespuesta).ToList();
    }

    // ==========================================
    // 6. REGISTRAR NUEVA UBICACION
    // ==========================================

    public async Task<UbicacionRespuestaDto> CrearAsync(
        CrearUbicacionDto dto,
        CancellationToken cancellationToken = default)
    {
        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        // Validar codigo
        if (string.IsNullOrWhiteSpace(dto.CodigoUbicacion))
        {
            throw new ArgumentException(
                "El codigo de ubicacion es obligatorio.");
        }

        // Validar nombre
        if (string.IsNullOrWhiteSpace(dto.NombreUbicacion))
        {
            throw new ArgumentException(
                "El nombre de ubicacion es obligatorio.");
        }

        string codigo = dto.CodigoUbicacion.Trim();
        string nombre = dto.NombreUbicacion.Trim();

        // Comprobar que el codigo no este duplicado
        bool existeCodigo =
            await _ubicacionRepository.ExisteCodigoAsync(
                codigo,
                null,
                cancellationToken);

        if (existeCodigo)
        {
            throw new InvalidOperationException(
                $"Ya existe una ubicacion con el codigo {codigo}.");
        }

        // Validar que el area exista y este activa
        await ValidarAreaActivaAsync(
            dto.IdArea,
            cancellationToken);

        var ubicacion = new Ubicacion
        {
            CodigoUbicacion = codigo,
            IdArea = dto.IdArea,
            NombreUbicacion = nombre,

            Descripcion = string.IsNullOrWhiteSpace(dto.Descripcion)
                ? null
                : dto.Descripcion.Trim(),

            Activo = true
        };

        await _ubicacionRepository.AgregarAsync(
            ubicacion,
            cancellationToken);

        // Recuperar la ubicacion registrada con sus relaciones
        var registrada =
            await _ubicacionRepository.ObtenerPorIdAsync(
                ubicacion.IdUbicacion,
                cancellationToken);

        if (registrada == null)
        {
            throw new InvalidOperationException(
                "La ubicacion fue registrada, pero no pudo recuperarse.");
        }

        return MapearRespuesta(registrada);
    }

    // ==========================================
    // 7. ACTUALIZAR UBICACION
    // ==========================================

    public async Task<UbicacionRespuestaDto> ActualizarAsync(
        int idUbicacion,
        ActualizarUbicacionDto dto,
        CancellationToken cancellationToken = default)
    {
        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        if (idUbicacion <= 0)
        {
            throw new ArgumentException(
                "El identificador de la ubicacion no es valido.");
        }

        var existente =
            await _ubicacionRepository.ObtenerPorIdAsync(
                idUbicacion,
                cancellationToken);

        if (existente == null)
        {
            throw new KeyNotFoundException(
                $"No existe la ubicacion con ID {idUbicacion}.");
        }

        if (string.IsNullOrWhiteSpace(dto.CodigoUbicacion))
        {
            throw new ArgumentException(
                "El codigo de ubicacion es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(dto.NombreUbicacion))
        {
            throw new ArgumentException(
                "El nombre de ubicacion es obligatorio.");
        }

        string codigo = dto.CodigoUbicacion.Trim();
        string nombre = dto.NombreUbicacion.Trim();

        // Comprobar que el codigo no pertenezca a otra ubicacion
        bool existeCodigo =
            await _ubicacionRepository.ExisteCodigoAsync(
                codigo,
                idUbicacion,
                cancellationToken);

        if (existeCodigo)
        {
            throw new InvalidOperationException(
                $"El codigo {codigo} ya pertenece a otra ubicacion.");
        }

        // Validar el area seleccionada
        await ValidarAreaActivaAsync(
            dto.IdArea,
            cancellationToken);

        // Evitar desactivar una ubicacion que contiene activos
        if (existente.Activo && !dto.Activo)
        {
            await ValidarDesactivacionAsync(
                idUbicacion,
                cancellationToken);
        }

        existente.CodigoUbicacion = codigo;
        existente.IdArea = dto.IdArea;
        existente.NombreUbicacion = nombre;

        existente.Descripcion =
            string.IsNullOrWhiteSpace(dto.Descripcion)
                ? null
                : dto.Descripcion.Trim();

        existente.Activo = dto.Activo;

        await _ubicacionRepository.ActualizarAsync(
            existente,
            cancellationToken);

        var actualizada =
            await _ubicacionRepository.ObtenerPorIdAsync(
                idUbicacion,
                cancellationToken);

        if (actualizada == null)
        {
            throw new InvalidOperationException(
                "No se pudo recuperar la ubicacion actualizada.");
        }

        return MapearRespuesta(actualizada);
    }

    // ==========================================
    // 8. ACTIVAR O DESACTIVAR UBICACION
    // ==========================================

    public async Task CambiarEstadoAsync(
        int idUbicacion,
        bool activo,
        CancellationToken cancellationToken = default)
    {
        if (idUbicacion <= 0)
        {
            throw new ArgumentException(
                "El identificador de la ubicacion no es valido.");
        }

        var ubicacion =
            await _ubicacionRepository.ObtenerPorIdAsync(
                idUbicacion,
                cancellationToken);

        if (ubicacion == null)
        {
            throw new KeyNotFoundException(
                $"No existe la ubicacion con ID {idUbicacion}.");
        }

        if (activo)
        {
            // Comprobar que su area y servicio esten activos
            await ValidarAreaActivaAsync(
                ubicacion.IdArea,
                cancellationToken);
        }
        else if (ubicacion.Activo)
        {
            // Comprobar que no tenga activos asociados
            await ValidarDesactivacionAsync(
                idUbicacion,
                cancellationToken);
        }

        await _ubicacionRepository.CambiarEstadoAsync(
            idUbicacion,
            activo,
            cancellationToken);
    }

    // ==========================================
    // 9. VALIDAR AREA Y SERVICIO HOSPITALARIO
    // ==========================================

    private async Task ValidarAreaActivaAsync(
        int idArea,
        CancellationToken cancellationToken)
    {
        if (idArea <= 0)
        {
            throw new ArgumentException(
                "Debe seleccionar un area valida.");
        }

        var area = await _areaRepository.ObtenerPorIdAsync(
            idArea,
            cancellationToken);

        if (area == null)
        {
            throw new KeyNotFoundException(
                $"No existe el area con ID {idArea}.");
        }

        if (!area.Activo)
        {
            throw new InvalidOperationException(
                "No se puede utilizar un area inactiva.");
        }

        if (area.IdServicioNavigation == null ||
            !area.IdServicioNavigation.Activo)
        {
            throw new InvalidOperationException(
                "El servicio hospitalario del area se encuentra inactivo.");
        }
    }

    // ==========================================
    // 10. VALIDAR DESACTIVACION DE UBICACION
    // ==========================================

    private async Task ValidarDesactivacionAsync(
        int idUbicacion,
        CancellationToken cancellationToken)
    {
        bool tieneActivos =
            await _activoFijoRepository.TieneActivosAsociadosAsync(
                idUbicacion,
                cancellationToken);

        if (tieneActivos)
        {
            throw new InvalidOperationException(
                "No se puede desactivar la ubicacion porque tiene activos fijos asociados. " +
                "Primero debe trasladar los activos a otra ubicacion activa.");
        }
    }

    // ==========================================
    // 11. MAPEAR ENTIDAD A DTO
    // ==========================================

    private static UbicacionRespuestaDto MapearRespuesta(
        Ubicacion ubicacion)
    {
        return new UbicacionRespuestaDto
        {
            IdUbicacion = ubicacion.IdUbicacion,

            CodigoUbicacion = ubicacion.CodigoUbicacion,

            IdArea = ubicacion.IdArea,

            NombreArea = ubicacion.IdAreaNavigation.NombreArea,

            IdServicio = ubicacion.IdAreaNavigation.IdServicio,

            NombreServicio =
                ubicacion.IdAreaNavigation
                    .IdServicioNavigation.NombreServicio,

            NombreUbicacion = ubicacion.NombreUbicacion,

            Descripcion = ubicacion.Descripcion,

            Activo = ubicacion.Activo,

            FechaModificacion = ubicacion.FechaModificacion,

            IdUsuarioModificacion =
                ubicacion.IdUsuarioModificacion
        };
    }
}
