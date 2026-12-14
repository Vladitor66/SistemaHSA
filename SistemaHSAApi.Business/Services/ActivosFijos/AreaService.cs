
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

using SistemaHSAApi.Business.DTOs.ActivosFijos;
using SistemaHSAApi.Business.Interfaces.ActivosFijos;

using SistemaHSAApi.Data.Interfaces.ActivosFijos;
using SistemaHSAApi.Data.Interfaces.Compartidos;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Business.Services.ActivosFijos;

public class AreaService : IAreaService
{
    private readonly IAreaRepository _areaRepository;
    private readonly IServicioHospitalarioRepository _servicioRepository;
    private readonly IUbicacionRepository _ubicacionRepository;

    public AreaService(
        IAreaRepository areaRepository,
        IServicioHospitalarioRepository servicioRepository,
        IUbicacionRepository ubicacionRepository)
    {
        _areaRepository = areaRepository;
        _servicioRepository = servicioRepository;
        _ubicacionRepository = ubicacionRepository;
    }

    // ==========================================
    // 1. OBTENER TODAS LAS AREAS
    // ==========================================

    public async Task<IReadOnlyList<AreaRespuestaDto>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken = default)
    {
        var areas = await _areaRepository.ObtenerTodosAsync(
            cancellationToken);

        return areas.Select(MapearRespuesta).ToList();
    }

    // ==========================================
    // 2. OBTENER AREAS ACTIVAS
    // ==========================================

    public async Task<IReadOnlyList<AreaRespuestaDto>>
        ObtenerActivosAsync(
            CancellationToken cancellationToken = default)
    {
        var areas = await _areaRepository.ObtenerActivosAsync(
            cancellationToken);

        return areas.Select(MapearRespuesta).ToList();
    }

    // ==========================================
    // 3. BUSCAR AREA POR ID
    // ==========================================

    public async Task<AreaRespuestaDto?> ObtenerPorIdAsync(
        int idArea,
        CancellationToken cancellationToken = default)
    {
        var area = await _areaRepository.ObtenerPorIdAsync(
            idArea,
            cancellationToken);

        return area == null
            ? null
            : MapearRespuesta(area);
    }

    // ==========================================
    // 4. OBTENER AREAS POR SERVICIO
    // ==========================================

    public async Task<IReadOnlyList<AreaRespuestaDto>>
        ObtenerPorServicioAsync(
            int idServicio,
            CancellationToken cancellationToken = default)
    {
        if (idServicio <= 0)
        {
            throw new ArgumentException(
                "El identificador del servicio no es valido.");
        }

        var areas = await _areaRepository.ObtenerPorServicioAsync(
            idServicio,
            cancellationToken);

        return areas.Select(MapearRespuesta).ToList();
    }

    // ==========================================
    // 5. CREAR AREA
    // ==========================================

    public async Task<AreaRespuestaDto> CrearAsync(
        CrearAreaDto dto,
        CancellationToken cancellationToken = default)
    {
        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        if (string.IsNullOrWhiteSpace(dto.NombreArea))
        {
            throw new ArgumentException(
                "El nombre del area es obligatorio.");
        }

        // Comprobar que el servicio exista y este activo
        await ValidarServicioActivoAsync(
            dto.IdServicio,
            cancellationToken);

        var area = new Area
        {
            IdServicio = dto.IdServicio,
            NombreArea = dto.NombreArea.Trim(),
            Descripcion = string.IsNullOrWhiteSpace(dto.Descripcion)
                ? null
                : dto.Descripcion.Trim(),
            Activo = true
        };

        await _areaRepository.AgregarAsync(
            area,
            cancellationToken);

        var registrada = await _areaRepository.ObtenerPorIdAsync(
            area.IdArea,
            cancellationToken);

        if (registrada == null)
        {
            throw new InvalidOperationException(
                "El area fue registrada, pero no pudo recuperarse.");
        }

        return MapearRespuesta(registrada);
    }

    // ==========================================
    // 6. ACTUALIZAR AREA
    // ==========================================

    public async Task<AreaRespuestaDto> ActualizarAsync(
        int idArea,
        ActualizarAreaDto dto,
        CancellationToken cancellationToken = default)
    {
        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        if (idArea <= 0)
        {
            throw new ArgumentException(
                "El identificador del area no es valido.");
        }

        if (string.IsNullOrWhiteSpace(dto.NombreArea))
        {
            throw new ArgumentException(
                "El nombre del area es obligatorio.");
        }

        var existente = await _areaRepository.ObtenerPorIdAsync(
            idArea,
            cancellationToken);

        if (existente == null)
        {
            throw new KeyNotFoundException(
                $"No existe el area con ID {idArea}.");
        }

        // Validar el servicio relacionado
        await ValidarServicioActivoAsync(
            dto.IdServicio,
            cancellationToken);

        // Si se desactiva, comprobar sus ubicaciones
        if (!dto.Activo)
        {
            await ValidarDesactivacionAsync(
                idArea,
                cancellationToken);
        }

        existente.IdServicio = dto.IdServicio;
        existente.NombreArea = dto.NombreArea.Trim();

        existente.Descripcion =
            string.IsNullOrWhiteSpace(dto.Descripcion)
                ? null
                : dto.Descripcion.Trim();

        existente.Activo = dto.Activo;

        await _areaRepository.ActualizarAsync(
            existente,
            cancellationToken);

        var actualizada = await _areaRepository.ObtenerPorIdAsync(
            idArea,
            cancellationToken);

        if (actualizada == null)
        {
            throw new InvalidOperationException(
                "No se pudo recuperar el area actualizada.");
        }

        return MapearRespuesta(actualizada);
    }

    // ==========================================
    // 7. ACTIVAR O DESACTIVAR AREA
    // ==========================================

    public async Task CambiarEstadoAsync(
        int idArea,
        bool activo,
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

        if (activo)
        {
            await ValidarServicioActivoAsync(
                area.IdServicio,
                cancellationToken);
        }
        else
        {
            await ValidarDesactivacionAsync(
                idArea,
                cancellationToken);
        }

        await _areaRepository.CambiarEstadoAsync(
            idArea,
            activo,
            cancellationToken);
    }

    // ==========================================
    // 8. VALIDAR SERVICIO HOSPITALARIO
    // ==========================================

    private async Task ValidarServicioActivoAsync(
        int idServicio,
        CancellationToken cancellationToken)
    {
        if (idServicio <= 0)
        {
            throw new ArgumentException(
                "Debe seleccionar un servicio hospitalario valido.");
        }

        bool existeActivo =
            await _servicioRepository.ExisteActivoAsync(
                idServicio,
                cancellationToken);

        if (!existeActivo)
        {
            throw new InvalidOperationException(
                "El servicio hospitalario seleccionado no existe o esta inactivo.");
        }
    }

    // ==========================================
    // 9. VALIDAR DESACTIVACION DEL AREA
    // ==========================================

    private async Task ValidarDesactivacionAsync(
        int idArea,
        CancellationToken cancellationToken)
    {
        var ubicaciones =
            await _ubicacionRepository.ObtenerPorAreaAsync(
                idArea,
                cancellationToken);

        bool tieneUbicacionesActivas =
            ubicaciones.Any(u => u.Activo);

        if (tieneUbicacionesActivas)
        {
            throw new InvalidOperationException(
                "No se puede desactivar el area porque tiene ubicaciones activas.");
        }
    }

    // ==========================================
    // 10. MAPEAR ENTIDAD A DTO
    // ==========================================

    private static AreaRespuestaDto MapearRespuesta(Area area)
    {
        return new AreaRespuestaDto
        {
            IdArea = area.IdArea,
            IdServicio = area.IdServicio,
            NombreServicio = area.IdServicioNavigation.NombreServicio,
            NombreArea = area.NombreArea,
            Descripcion = area.Descripcion,
            Activo = area.Activo,
            FechaModificacion = area.FechaModificacion,
            IdUsuarioModificacion = area.IdUsuarioModificacion
        };
    }
}
