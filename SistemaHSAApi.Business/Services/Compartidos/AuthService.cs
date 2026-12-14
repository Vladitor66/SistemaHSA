
using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

using SistemaHSAApi.Business.Configuracion;
using SistemaHSAApi.Business.DTOs.Compartidos;
using SistemaHSAApi.Business.Interfaces.Compartidos;

using SistemaHSAApi.Data.Interfaces.Compartidos;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Business.Services.Compartidos;

public class AuthService : IAuthService
{
    private readonly IUsuarioRepository _usuarioRepository;
    private readonly IPasswordHasher<Usuario> _passwordHasher;
    private readonly JwtSettings _jwtSettings;

    public AuthService(
        IUsuarioRepository usuarioRepository,
        IPasswordHasher<Usuario> passwordHasher,
        IOptions<JwtSettings> jwtOptions)
    {
        _usuarioRepository = usuarioRepository;
        _passwordHasher = passwordHasher;
        _jwtSettings = jwtOptions.Value;

        // Validar configuracion JWT
        if (string.IsNullOrWhiteSpace(_jwtSettings.Key) ||
            Encoding.UTF8.GetByteCount(_jwtSettings.Key) < 32)
        {
            throw new InvalidOperationException(
                "La clave JWT debe tener al menos 32 bytes."
            );
        }

        if (string.IsNullOrWhiteSpace(_jwtSettings.Issuer) ||
            string.IsNullOrWhiteSpace(_jwtSettings.Audience))
        {
            throw new InvalidOperationException(
                "La configuracion JWT esta incompleta."
            );
        }

        if (_jwtSettings.ExpiresInMinutes <= 0)
        {
            throw new InvalidOperationException(
                "El tiempo de expiracion JWT no es valido."
            );
        }
    }

    // ==========================================
    // 1. INICIAR SESION
    // ==========================================

    public async Task<LoginRespuestaDto?> IniciarSesionAsync(
        LoginSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        if (solicitud == null)
        {
            throw new ArgumentNullException(nameof(solicitud));
        }

        if (string.IsNullOrWhiteSpace(solicitud.NombreUsuario) ||
            string.IsNullOrWhiteSpace(solicitud.Clave))
        {
            return null;
        }

        // ======================================
        // 2. BUSCAR USUARIO
        // ======================================

        var usuario =
            await _usuarioRepository.ObtenerPorNombreUsuarioAsync(
                solicitud.NombreUsuario.Trim(),
                cancellationToken
            );

        // Comprobar existencia y estado
        if (usuario == null || !usuario.Activo)
        {
            return null;
        }

        // Comprobar que tenga una contrasena registrada
        if (string.IsNullOrWhiteSpace(usuario.ClaveHash))
        {
            return null;
        }

        // ======================================
        // 3. VERIFICAR CONTRASENA
        // ======================================

        var resultado = _passwordHasher.VerifyHashedPassword(
            usuario,
            usuario.ClaveHash,
            solicitud.Clave
        );

        if (resultado == PasswordVerificationResult.Failed)
        {
            return null;
        }

        // ======================================
        // 4. PREPARAR FECHAS DEL TOKEN
        // ======================================

        DateTime fechaActual = DateTime.UtcNow;

        DateTime fechaExpiracion =
            fechaActual.AddMinutes(
                _jwtSettings.ExpiresInMinutes
            );

        // ======================================
        // 5. CREAR CLAIMS DEL USUARIO
        // ======================================

        var claims = new List<Claim>
        {
            new Claim(
                ClaimTypes.NameIdentifier,
                usuario.IdUsuario.ToString()
            ),

            new Claim(
                "idUsuario",
                usuario.IdUsuario.ToString()
            ),

            new Claim(
                ClaimTypes.Name,
                usuario.NombreUsuario
            ),

            new Claim(
                ClaimTypes.Role,
                usuario.Rol
            ),

            new Claim(
                "idPersonal",
                usuario.IdPersonal.ToString()
            ),

            new Claim(
                JwtRegisteredClaimNames.Jti,
                Guid.NewGuid().ToString()
            )
        };

        // ======================================
        // 6. GENERAR FIRMA DEL TOKEN
        // ======================================

        var key = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(_jwtSettings.Key)
        );

        var credentials = new SigningCredentials(
            key,
            SecurityAlgorithms.HmacSha256
        );

        // ======================================
        // 7. GENERAR TOKEN JWT
        // ======================================

        var token = new JwtSecurityToken(
            issuer: _jwtSettings.Issuer,
            audience: _jwtSettings.Audience,
            claims: claims,
            notBefore: fechaActual,
            expires: fechaExpiracion,
            signingCredentials: credentials
        );

        string tokenGenerado =
            new JwtSecurityTokenHandler().WriteToken(token);

        // ======================================
        // 8. DEVOLVER RESPUESTA
        // ======================================

        return new LoginRespuestaDto
        {
            AccessToken = tokenGenerado,

            TokenType = "Bearer",

            ExpiresAtUtc = fechaExpiracion,

            IdUsuario = usuario.IdUsuario,

            IdPersonal = usuario.IdPersonal,

            NombreUsuario = usuario.NombreUsuario,

            Rol = usuario.Rol
        };
    }
}
