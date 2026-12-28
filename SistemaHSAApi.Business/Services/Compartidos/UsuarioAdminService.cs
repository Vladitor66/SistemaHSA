
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

using Microsoft.AspNetCore.Identity;

using SistemaHSAApi.Business.DTOs.Compartidos;
using SistemaHSAApi.Business.Interfaces.Compartidos;

using SistemaHSAApi.Data.Interfaces.Compartidos;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Business.Services.Compartidos;

public class UsuarioAdminService : IUsuarioAdminService
{
    private readonly IUsuarioRepository _usuarioRepository;
    private readonly IPersonalRepository _personalRepository;
    private readonly IPasswordHasher<Usuario> _passwordHasher;

    public UsuarioAdminService(
        IUsuarioRepository usuarioRepository,
        IPersonalRepository personalRepository,
        IPasswordHasher<Usuario> passwordHasher)
    {
        _usuarioRepository = usuarioRepository;
        _personalRepository = personalRepository;
        _passwordHasher = passwordHasher;
    }

    // ==========================================
    // 1. LISTAR USUARIOS
    // ==========================================

    public async Task<IReadOnlyList<UsuarioResumenDto>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken = default)
    {
        var usuarios = await _usuarioRepository.ObtenerTodosAsync(
            cancellationToken
        );

        return usuarios.Select(MapearUsuario).ToList();
    }

    // ==========================================
    // 2. PERSONAL SIN CUENTA
    // ==========================================

    public async Task<IReadOnlyList<PersonalDisponibleUsuarioDto>>
        ObtenerPersonalSinCuentaAsync(
            CancellationToken cancellationToken = default)
    {
        var personal =
            await _usuarioRepository.ObtenerPersonalSinCuentaAsync(
                cancellationToken
            );

        return personal.Select(p => new PersonalDisponibleUsuarioDto
        {
            IdPersonal = p.IdPersonal,
            Ci = p.Ci,
            Nombres = p.Nombres,
            Apellidos = p.Apellidos,
            Cargo = p.Cargo,
            Estado = p.Estado
        }).ToList();
    }

    // ==========================================
    // 3. OBTENER USUARIO POR ID
    // ==========================================

    public async Task<UsuarioResumenDto?> ObtenerPorIdAsync(
        int idUsuario,
        CancellationToken cancellationToken = default)
    {
        if (idUsuario <= 0)
        {
            throw new ArgumentException(
                "El identificador del usuario no es válido."
            );
        }

        var usuario = await _usuarioRepository.ObtenerPorIdAsync(
            idUsuario,
            cancellationToken
        );

        return usuario == null ? null : MapearUsuario(usuario);
    }

    // ==========================================
    // 4. CREAR CUENTA
    // ==========================================

    public async Task<UsuarioResumenDto> CrearAsync(
        CrearUsuarioDto dto,
        CancellationToken cancellationToken = default)
    {
        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        if (dto.IdPersonal <= 0)
        {
            throw new ArgumentException(
                "Debe seleccionar un trabajador válido."
            );
        }

        string nombreUsuario = NormalizarNombreUsuario(
            dto.NombreUsuario
        );

        ValidarNombreUsuario(nombreUsuario);
        ValidarClave(dto.Clave);

        string rol = NormalizarRol(dto.Rol);

        var personal = await _personalRepository.ObtenerPorIdAsync(
            dto.IdPersonal,
            cancellationToken
        );

        if (personal == null)
        {
            throw new KeyNotFoundException(
                "No se encontró el trabajador seleccionado."
            );
        }

        if (!string.Equals(
            personal.Estado,
            "ACTIVO",
            StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException(
                "No se puede crear una cuenta para un trabajador inactivo."
            );
        }

        if (await _usuarioRepository.ExisteCuentaParaPersonalAsync(
            dto.IdPersonal,
            cancellationToken))
        {
            throw new InvalidOperationException(
                "El trabajador ya tiene una cuenta de usuario."
            );
        }

        if (await _usuarioRepository.ExisteNombreUsuarioAsync(
            nombreUsuario,
            null,
            cancellationToken))
        {
            throw new InvalidOperationException(
                "El nombre de usuario ya está registrado."
            );
        }

        var usuario = new Usuario
        {
            IdPersonal = personal.IdPersonal,
            NombreUsuario = nombreUsuario,
            Rol = rol,
            Activo = true,
            FechaCreacion = DateTime.UtcNow
        };

        usuario.ClaveHash = _passwordHasher.HashPassword(
            usuario,
            dto.Clave
        );

        await _usuarioRepository.AgregarAsync(
            usuario,
            cancellationToken
        );

        var registrado = await _usuarioRepository.ObtenerPorIdAsync(
            usuario.IdUsuario,
            cancellationToken
        );

        if (registrado == null)
        {
            throw new InvalidOperationException(
                "La cuenta se creó, pero no se pudo recuperar su información."
            );
        }

        return MapearUsuario(registrado);
    }

    // ==========================================
    // 5. ACTIVAR / DESACTIVAR
    // ==========================================

    public async Task CambiarEstadoAsync(
        int idUsuario,
        CambiarEstadoUsuarioDto dto,
        CancellationToken cancellationToken = default)
    {
        if (idUsuario <= 0)
        {
            throw new ArgumentException(
                "El identificador del usuario no es válido."
            );
        }

        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        var usuario = await _usuarioRepository.ObtenerPorIdAsync(
            idUsuario,
            cancellationToken
        );

        if (usuario == null)
        {
            throw new KeyNotFoundException(
                "No se encontró la cuenta solicitada."
            );
        }

        if (usuario.Activo &&
            !dto.Activo &&
            usuario.Rol == "ADMINISTRADOR")
        {
            int administradores =
                await _usuarioRepository.ContarAdministradoresActivosAsync(
                    cancellationToken
                );

            if (administradores <= 1)
            {
                throw new InvalidOperationException(
                    "No se puede desactivar al último administrador activo."
                );
            }
        }

        usuario.Activo = dto.Activo;

        await _usuarioRepository.ActualizarAsync(
            usuario,
            cancellationToken
        );
    }

    // ==========================================
    // 6. CAMBIAR ROL
    // ==========================================

    public async Task CambiarRolAsync(
        int idUsuario,
        CambiarRolUsuarioDto dto,
        CancellationToken cancellationToken = default)
    {
        if (idUsuario <= 0)
        {
            throw new ArgumentException(
                "El identificador del usuario no es válido."
            );
        }

        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        string nuevoRol = NormalizarRol(dto.Rol);

        var usuario = await _usuarioRepository.ObtenerPorIdAsync(
            idUsuario,
            cancellationToken
        );

        if (usuario == null)
        {
            throw new KeyNotFoundException(
                "No se encontró la cuenta solicitada."
            );
        }

        if (usuario.Activo &&
            usuario.Rol == "ADMINISTRADOR" &&
            nuevoRol != "ADMINISTRADOR")
        {
            int administradores =
                await _usuarioRepository.ContarAdministradoresActivosAsync(
                    cancellationToken
                );

            if (administradores <= 1)
            {
                throw new InvalidOperationException(
                    "No se puede retirar el rol al último administrador activo."
                );
            }
        }

        usuario.Rol = nuevoRol;

        await _usuarioRepository.ActualizarAsync(
            usuario,
            cancellationToken
        );
    }

    // ==========================================
    // 7. RESTABLECER CONTRASEÑA
    // ==========================================

    public async Task RestablecerClaveAsync(
        int idUsuario,
        RestablecerClaveUsuarioDto dto,
        CancellationToken cancellationToken = default)
    {
        if (idUsuario <= 0)
        {
            throw new ArgumentException(
                "El identificador del usuario no es válido."
            );
        }

        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        ValidarClave(dto.NuevaClave);

        var usuario = await _usuarioRepository.ObtenerPorIdAsync(
            idUsuario,
            cancellationToken
        );

        if (usuario == null)
        {
            throw new KeyNotFoundException(
                "No se encontró la cuenta solicitada."
            );
        }

        usuario.ClaveHash = _passwordHasher.HashPassword(
            usuario,
            dto.NuevaClave
        );

        await _usuarioRepository.ActualizarAsync(
            usuario,
            cancellationToken
        );
    }

    // ==========================================
    // 8. NORMALIZAR NOMBRE DE USUARIO
    // ==========================================

    private static string NormalizarNombreUsuario(string? nombre)
    {
        if (string.IsNullOrWhiteSpace(nombre))
        {
            throw new ArgumentException(
                "El nombre de usuario es obligatorio."
            );
        }

        return nombre.Trim().ToLowerInvariant();
    }

    private static void ValidarNombreUsuario(string nombre)
    {
        if (nombre.Length < 3 || nombre.Length > 100)
        {
            throw new ArgumentException(
                "El nombre de usuario debe tener entre 3 y 100 caracteres."
            );
        }

        if (nombre.Any(char.IsWhiteSpace))
        {
            throw new ArgumentException(
                "El nombre de usuario no puede contener espacios."
            );
        }
    }

    // ==========================================
    // 9. VALIDAR CONTRASEÑA
    // ==========================================

    private static void ValidarClave(string? clave)
    {
        if (string.IsNullOrWhiteSpace(clave))
        {
            throw new ArgumentException(
                "La contraseña es obligatoria."
            );
        }

        if (clave.Length < 12 || clave.Length > 128)
        {
            throw new ArgumentException(
                "La contraseña debe tener entre 12 y 128 caracteres."
            );
        }

        bool mayuscula = clave.Any(char.IsUpper);
        bool minuscula = clave.Any(char.IsLower);
        bool numero = clave.Any(char.IsDigit);

        if (!mayuscula || !minuscula || !numero)
        {
            throw new ArgumentException(
                "La contraseña debe incluir mayúsculas, minúsculas y números."
            );
        }
    }

    // ==========================================
    // 10. VALIDAR ROL
    // ==========================================

    private static string NormalizarRol(string? rol)
    {
        if (string.IsNullOrWhiteSpace(rol))
        {
            throw new ArgumentException(
                "Debe seleccionar un rol."
            );
        }

        string resultado = rol.Trim().ToUpperInvariant();

        if (resultado != "ADMINISTRADOR" &&
            resultado != "TRABAJADOR")
        {
            throw new ArgumentException(
                "El rol seleccionado no está permitido."
            );
        }

        return resultado;
    }

    // ==========================================
    // 11. MAPEAR USUARIO
    // ==========================================

    private static UsuarioResumenDto MapearUsuario(
        Usuario usuario)
    {
        var personal = usuario.IdPersonalNavigation;

        return new UsuarioResumenDto
        {
            IdUsuario = usuario.IdUsuario,
            IdPersonal = usuario.IdPersonal,
            NombreUsuario = usuario.NombreUsuario,
            Rol = usuario.Rol,
            Activo = usuario.Activo,
            FechaCreacion = usuario.FechaCreacion,

            Ci = personal?.Ci ?? string.Empty,
            Nombres = personal?.Nombres ?? string.Empty,
            Apellidos = personal?.Apellidos ?? string.Empty,
            Cargo = personal?.Cargo,
            EstadoPersonal = personal?.Estado
        };
    }
}
