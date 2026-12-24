
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

using SistemaHSAApi.Business.DTOs.Compartidos;
using SistemaHSAApi.Business.Interfaces.Compartidos;

using SistemaHSAApi.Data.Interfaces.Compartidos;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Business.Services.Compartidos;

public class PersonalService : IPersonalService
{
    private readonly IPersonalRepository _personalRepository;
    private readonly IServicioHospitalarioRepository _servicioRepository;

    public PersonalService(
        IPersonalRepository personalRepository,
        IServicioHospitalarioRepository servicioRepository)
    {
        _personalRepository = personalRepository;
        _servicioRepository = servicioRepository;
    }

    // ==========================================
    // 1. OBTENER TODO EL PERSONAL
    // ==========================================

    public async Task<IReadOnlyList<PersonalResumenDto>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken = default)
    {
        var personal = await _personalRepository.ObtenerTodosAsync(
            cancellationToken
        );

        return personal.Select(MapearPersonal).ToList();
    }

    // ==========================================
    // 2. OBTENER PERSONAL POR ID
    // ==========================================

    public async Task<PersonalResumenDto?> ObtenerPorIdAsync(
        int idPersonal,
        CancellationToken cancellationToken = default)
    {
        if (idPersonal <= 0)
        {
            throw new ArgumentException(
                "El identificador del trabajador no es válido."
            );
        }

        var personal = await _personalRepository.ObtenerPorIdAsync(
            idPersonal,
            cancellationToken
        );

        return personal == null ? null : MapearPersonal(personal);
    }

    // ==========================================
    // 3. REGISTRAR PERSONAL
    // ==========================================

    public async Task<PersonalResumenDto> CrearAsync(
        CrearPersonalDto dto,
        CancellationToken cancellationToken = default)
    {
        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        ValidarDatos(
            dto.Ci,
            dto.Nombres,
            dto.Apellidos,
            dto.Cargo,
            dto.Especialidad,
            dto.CodigoBiometrico
        );

        string ci = dto.Ci.Trim();

        string? codigoBiometrico =
            NormalizarOpcional(dto.CodigoBiometrico);

        if (await _personalRepository.ExisteCiAsync(
            ci, null, cancellationToken))
        {
            throw new InvalidOperationException(
                "Ya existe un trabajador registrado con ese CI."
            );
        }

        if (codigoBiometrico != null &&
            await _personalRepository.ExisteCodigoBiometricoAsync(
                codigoBiometrico,
                null,
                cancellationToken))
        {
            throw new InvalidOperationException(
                "El código biométrico ya pertenece a otro trabajador."
            );
        }

        await ValidarServicioAsync(
            dto.IdServicio,
            cancellationToken
        );

        var personal = new Personal
        {
            Ci = ci,
            Nombres = dto.Nombres.Trim(),
            Apellidos = dto.Apellidos.Trim(),
            Cargo = NormalizarOpcional(dto.Cargo),
            Especialidad = NormalizarOpcional(dto.Especialidad),
            IdServicio = dto.IdServicio,
            CodigoBiometrico = codigoBiometrico,
            Estado = "ACTIVO",
            FechaRegistro = DateOnly.FromDateTime(DateTime.Today)
        };

        await _personalRepository.AgregarAsync(
            personal,
            cancellationToken
        );

        var registrado = await _personalRepository.ObtenerPorIdAsync(
            personal.IdPersonal,
            cancellationToken
        );

        if (registrado == null)
        {
            throw new InvalidOperationException(
                "El trabajador fue registrado, pero no se pudo recuperar."
            );
        }

        return MapearPersonal(registrado);
    }

    // ==========================================
    // 4. ACTUALIZAR PERSONAL
    // ==========================================

    public async Task<PersonalResumenDto> ActualizarAsync(
        int idPersonal,
        ActualizarPersonalDto dto,
        CancellationToken cancellationToken = default)
    {
        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        if (idPersonal <= 0)
        {
            throw new ArgumentException(
                "El identificador del trabajador no es válido."
            );
        }

        var existente = await _personalRepository.ObtenerPorIdAsync(
            idPersonal,
            cancellationToken
        );

        if (existente == null)
        {
            throw new KeyNotFoundException(
                $"No existe el trabajador con ID {idPersonal}."
            );
        }

        ValidarDatos(
            dto.Ci,
            dto.Nombres,
            dto.Apellidos,
            dto.Cargo,
            dto.Especialidad,
            dto.CodigoBiometrico
        );

        string ci = dto.Ci.Trim();

        string? codigoBiometrico =
            NormalizarOpcional(dto.CodigoBiometrico);

        if (await _personalRepository.ExisteCiAsync(
            ci, idPersonal, cancellationToken))
        {
            throw new InvalidOperationException(
                "El CI ingresado pertenece a otro trabajador."
            );
        }

        if (codigoBiometrico != null &&
            await _personalRepository.ExisteCodigoBiometricoAsync(
                codigoBiometrico,
                idPersonal,
                cancellationToken))
        {
            throw new InvalidOperationException(
                "El código biométrico pertenece a otro trabajador."
            );
        }

        await ValidarServicioAsync(
            dto.IdServicio,
            cancellationToken
        );

        existente.Ci = ci;
        existente.Nombres = dto.Nombres.Trim();
        existente.Apellidos = dto.Apellidos.Trim();
        existente.Cargo = NormalizarOpcional(dto.Cargo);
        existente.Especialidad = NormalizarOpcional(dto.Especialidad);
        existente.IdServicio = dto.IdServicio;
        existente.CodigoBiometrico = codigoBiometrico;

        await _personalRepository.ActualizarAsync(
            existente,
            cancellationToken
        );

        var actualizado = await _personalRepository.ObtenerPorIdAsync(
            idPersonal,
            cancellationToken
        );

        if (actualizado == null)
        {
            throw new InvalidOperationException(
                "No se pudo recuperar el trabajador actualizado."
            );
        }

        return MapearPersonal(actualizado);
    }

    // ==========================================
    // 5. CAMBIAR ESTADO DEL PERSONAL
    // ==========================================

    public async Task CambiarEstadoAsync(
        int idPersonal,
        CambiarEstadoPersonalDto dto,
        CancellationToken cancellationToken = default)
    {
        if (idPersonal <= 0)
        {
            throw new ArgumentException(
                "El identificador del trabajador no es válido."
            );
        }

        if (dto == null ||
            string.IsNullOrWhiteSpace(dto.Estado))
        {
            throw new ArgumentException(
                "Debe indicar el estado del trabajador."
            );
        }

        string estado = dto.Estado.Trim().ToUpperInvariant();

        if (estado != "ACTIVO" && estado != "INACTIVO")
        {
            throw new ArgumentException(
                "El estado debe ser ACTIVO o INACTIVO."
            );
        }

        var personal = await _personalRepository.ObtenerPorIdAsync(
            idPersonal,
            cancellationToken
        );

        if (personal == null)
        {
            throw new KeyNotFoundException(
                $"No existe el trabajador con ID {idPersonal}."
            );
        }

        await _personalRepository.CambiarEstadoAsync(
            idPersonal,
            estado,
            cancellationToken
        );
    }

    // ==========================================
    // 6. OBTENER SERVICIOS HOSPITALARIOS ACTIVOS
    // ==========================================

    public async Task<IReadOnlyList<ServicioHospitalarioResumenDto>>
        ObtenerServiciosActivosAsync(
            CancellationToken cancellationToken = default)
    {
        var servicios = await _servicioRepository.ObtenerTodosAsync(
            cancellationToken
        );

        return servicios
            .Where(s => s.Activo)
            .OrderBy(s => s.NombreServicio)
            .Select(s => new ServicioHospitalarioResumenDto
            {
                IdServicio = s.IdServicio,
                NombreServicio = s.NombreServicio,
                Descripcion = s.Descripcion,
                Activo = s.Activo
            })
            .ToList();
    }

    // ==========================================
    // 7. VALIDAR SERVICIO
    // ==========================================

    private async Task ValidarServicioAsync(
        int? idServicio,
        CancellationToken cancellationToken)
    {
        if (!idServicio.HasValue)
        {
            return;
        }

        if (idServicio.Value <= 0)
        {
            throw new ArgumentException(
                "El servicio seleccionado no es válido."
            );
        }

        bool existe = await _servicioRepository.ExisteActivoAsync(
            idServicio.Value,
            cancellationToken
        );

        if (!existe)
        {
            throw new InvalidOperationException(
                "El servicio seleccionado no existe o está inactivo."
            );
        }
    }

    // ==========================================
    // 8. VALIDAR DATOS
    // ==========================================

    private static void ValidarDatos(
        string ci,
        string nombres,
        string apellidos,
        string? cargo,
        string? especialidad,
        string? codigoBiometrico)
    {
        if (string.IsNullOrWhiteSpace(ci))
            throw new ArgumentException("El CI es obligatorio.");

        if (string.IsNullOrWhiteSpace(nombres))
            throw new ArgumentException("Los nombres son obligatorios.");

        if (string.IsNullOrWhiteSpace(apellidos))
            throw new ArgumentException("Los apellidos son obligatorios.");

        ValidarLongitud(ci, 40, "El CI");
        ValidarLongitud(nombres, 200, "Los nombres");
        ValidarLongitud(apellidos, 200, "Los apellidos");

        ValidarLongitudOpcional(cargo, 200, "El cargo");
        ValidarLongitudOpcional(especialidad, 300, "La especialidad");
        ValidarLongitudOpcional(codigoBiometrico, 50, "El código biométrico");
    }

    private static void ValidarLongitud(
        string valor,
        int maximo,
        string campo)
    {
        if (valor.Trim().Length > maximo)
        {
            throw new ArgumentException(
                $"{campo} no puede superar los {maximo} caracteres."
            );
        }
    }

    private static void ValidarLongitudOpcional(
        string? valor,
        int maximo,
        string campo)
    {
        if (!string.IsNullOrWhiteSpace(valor) &&
            valor.Trim().Length > maximo)
        {
            throw new ArgumentException(
                $"{campo} no puede superar los {maximo} caracteres."
            );
        }
    }

    private static string? NormalizarOpcional(string? valor)
    {
        return string.IsNullOrWhiteSpace(valor)
            ? null
            : valor.Trim();
    }

    // ==========================================
    // 9. MAPEAR RESPUESTA
    // ==========================================

    private static PersonalResumenDto MapearPersonal(
        Personal personal)
    {
        return new PersonalResumenDto
        {
            IdPersonal = personal.IdPersonal,
            Ci = personal.Ci,
            Nombres = personal.Nombres,
            Apellidos = personal.Apellidos,
            Cargo = personal.Cargo,
            Especialidad = personal.Especialidad,
            IdServicio = personal.IdServicio,
            NombreServicio = personal.IdServicioNavigation?.NombreServicio,
            Estado = personal.Estado,
            FechaRegistro = personal.FechaRegistro,
            CodigoBiometrico = personal.CodigoBiometrico,
            TieneCuentaUsuario = personal.Usuario != null
        };
    }
}
