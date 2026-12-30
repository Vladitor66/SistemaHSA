
using System;
using System.Security.Claims;
using System.Text;

using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

using SistemaHSA.Infrastructure.Seed;

// Business - Configuracion
using SistemaHSAApi.Business.Configuracion;

// Business - Interfaces
using SistemaHSAApi.Business.Interfaces.ActivosFijos;
using SistemaHSAApi.Business.Interfaces.Compartidos;

// Business - Services
using SistemaHSAApi.Business.Services.ActivosFijos;
using SistemaHSAApi.Business.Services.Compartidos;

// Data - Context
using SistemaHSAApi.Data.Data;

// Data - Models
using SistemaHSAApi.Data.Models;
using SistemaHSAApi.Business.Interfaces.ActivosFijos.QR;
using SistemaHSAApi.Business.Services.ActivosFijos.QR;

// Data - Interfaces
using SistemaHSAApi.Data.Interfaces.ActivosFijos;
using SistemaHSAApi.Data.Interfaces.Compartidos;

// Data - Repositories
using SistemaHSAApi.Data.Repositories.ActivosFijos;
using SistemaHSAApi.Data.Repositories.Compartidos;

var builder = WebApplication.CreateBuilder(args);

// ==========================================
// 1. CONFIGURACION JWT
// ==========================================

var jwtKey = builder.Configuration["Jwt:Key"];
var jwtIssuer = builder.Configuration["Jwt:Issuer"];
var jwtAudience = builder.Configuration["Jwt:Audience"];

if (string.IsNullOrWhiteSpace(jwtKey) ||
    Encoding.UTF8.GetByteCount(jwtKey) < 32)
{
    throw new InvalidOperationException(
        "La clave JWT debe tener al menos 32 bytes."
    );
}

if (string.IsNullOrWhiteSpace(jwtIssuer) ||
    string.IsNullOrWhiteSpace(jwtAudience))
{
    throw new InvalidOperationException(
        "La configuración JWT de Issuer y Audience es obligatoria."
    );
}

builder.Services.Configure<JwtSettings>(
    builder.Configuration.GetSection("Jwt")
);

// ==========================================
// 2. CONTROLADORES Y SWAGGER
// ==========================================

builder.Services.AddControllers();

builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    options.AddSecurityDefinition(
        "Bearer",
        new OpenApiSecurityScheme
        {
            Description =
                "Ingrese el token JWT obtenido al iniciar sesión.",
            Name = "Authorization",
            In = ParameterLocation.Header,
            Type = SecuritySchemeType.Http,
            Scheme = "bearer",
            BearerFormat = "JWT"
        }
    );

    options.AddSecurityRequirement(
        new OpenApiSecurityRequirement
        {
            {
                new OpenApiSecurityScheme
                {
                    Reference = new OpenApiReference
                    {
                        Type = ReferenceType.SecurityScheme,
                        Id = "Bearer"
                    }
                },
                Array.Empty<string>()
            }
        }
    );
});

// ==========================================
// 3. CONEXION A SQL SERVER
// ==========================================

builder.Services.AddDbContext<SistemaHSAContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString(
            "HospitalConnection"
        )
    )
);

// ==========================================
// 4. AUTENTICACION JWT
// ==========================================

builder.Services
    .AddAuthentication(
        JwtBearerDefaults.AuthenticationScheme
    )
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters =
            new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidIssuer = jwtIssuer,

                ValidateAudience = true,
                ValidAudience = jwtAudience,

                ValidateLifetime = true,

                ValidateIssuerSigningKey = true,

                IssuerSigningKey = new SymmetricSecurityKey(
                    Encoding.UTF8.GetBytes(jwtKey)
                ),

                NameClaimType = ClaimTypes.Name,
                RoleClaimType = ClaimTypes.Role,

                RequireExpirationTime = true,

                ClockSkew = TimeSpan.FromMinutes(1)
            };

        // ======================================
        // VALIDACION DE CUENTA EN CADA SOLICITUD
        // ======================================

        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var principal = context.Principal;

                if (principal == null)
                {
                    context.Fail(
                        "No se pudo identificar al usuario."
                    );

                    return;
                }

                // Obtener identificadores del token.

                string? idUsuarioTexto =
                    principal.FindFirst("idUsuario")?.Value;

                string? idPersonalTexto =
                    principal.FindFirst("idPersonal")?.Value;

                string? nombreToken =
                    principal.FindFirst(ClaimTypes.Name)?.Value;

                string? rolToken =
                    principal.FindFirst(ClaimTypes.Role)?.Value;

                // Validar estructura de claims.

                if (!int.TryParse(
                    idUsuarioTexto,
                    out int idUsuario) ||
                    !int.TryParse(
                    idPersonalTexto,
                    out int idPersonal) ||
                    string.IsNullOrWhiteSpace(nombreToken) ||
                    string.IsNullOrWhiteSpace(rolToken))
                {
                    context.Fail(
                        "El token no contiene los datos requeridos."
                    );

                    return;
                }

                // Obtener contexto de base de datos.

                var dbContext = context.HttpContext
                    .RequestServices
                    .GetRequiredService<SistemaHSAContext>();

                try
                {
                    // Consultar cuenta y trabajador actuales.

                    var usuario = await dbContext.Usuarios
                        .AsNoTracking()
                        .Include(u => u.IdPersonalNavigation)
                        .FirstOrDefaultAsync(
                            u => u.IdUsuario == idUsuario,
                            context.HttpContext.RequestAborted
                        );

                    // La cuenta debe existir y estar activa.

                    if (usuario == null || !usuario.Activo)
                    {
                        context.Fail(
                            "La cuenta está desactivada o no existe."
                        );

                        return;
                    }

                    // Comprobar vinculación con Personal.

                    var personal = usuario.IdPersonalNavigation;

                    if (personal == null ||
                        personal.IdPersonal != idPersonal ||
                        !string.Equals(
                            personal.Estado,
                            "ACTIVO",
                            StringComparison.OrdinalIgnoreCase))
                    {
                        context.Fail(
                            "El trabajador no está habilitado para ingresar."
                        );

                        return;
                    }

                    // Comprobar nombre de usuario.

                    if (!string.Equals(
                        usuario.NombreUsuario,
                        nombreToken,
                        StringComparison.Ordinal))
                    {
                        context.Fail(
                            "La identidad del usuario no coincide."
                        );

                        return;
                    }

                    // Comprobar que el rol del token siga vigente.

                    if (!string.Equals(
                        usuario.Rol,
                        rolToken,
                        StringComparison.OrdinalIgnoreCase))
                    {
                        context.Fail(
                            "Los permisos del usuario han cambiado."
                        );

                        return;
                    }
                }
                catch (OperationCanceledException)
                    when (context.HttpContext.RequestAborted
                        .IsCancellationRequested)
                {
                    throw;
                }
                catch (Exception)
                {
                    // Si no se puede comprobar la cuenta,
                    // se deniega el acceso por seguridad.

                    context.Fail(
                        "No fue posible validar la sesión."
                    );
                }
            }
        };
    });

builder.Services.AddAuthorization();

// ==========================================
// 4.1. CORS - FRONTEND REACT
// ==========================================

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendDevelopment", policy =>
    {
        policy.WithOrigins("http://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// ==========================================
// 5. UNIT OF WORK
// ==========================================

builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();

// ==========================================
// 6. REPOSITORIOS - ACTIVOS FIJOS
// ==========================================

builder.Services.AddScoped<
    IActivoFijoRepository,
    ActivoFijoRepository
>();

builder.Services.AddScoped<
    IAreaRepository,
    AreaRepository
>();

builder.Services.AddScoped<
    IAsignacionActivoRepository,
    AsignacionActivoRepository
>();

builder.Services.AddScoped<
    IAuditoriaModificacionRepository,
    AuditoriaModificacionRepository
>();

builder.Services.AddScoped<
    IDetalleAsignacionActivoRepository,
    DetalleAsignacionActivoRepository
>();

builder.Services.AddScoped<
    IHistorialActivoRepository,
    HistorialActivoRepository
>();

builder.Services.AddScoped<
    IParametroRepository,
    ParametroRepository
>();

builder.Services.AddScoped<
    IUbicacionRepository,
    UbicacionRepository
>();

// ==========================================
// 7. REPOSITORIOS COMPARTIDOS
// ==========================================

builder.Services.AddScoped<
    IServicioHospitalarioRepository,
    ServicioHospitalarioRepository
>();

builder.Services.AddScoped<
    IUsuarioRepository,
    UsuarioRepository
>();

builder.Services.AddScoped<
    IPersonalRepository,
    PersonalRepository
>();
builder.Services.AddScoped<
    IActivoFijoQrService,
    ActivoFijoQrService
>();
// ==========================================
// 8. SERVICIOS - ACTIVOS FIJOS
// ==========================================

builder.Services.AddScoped<
    IActivoFijoService,
    ActivoFijoService
>();

builder.Services.AddScoped<
    IAreaService,
    AreaService
>();

builder.Services.AddScoped<
    IParametroService,
    ParametroService
>();

builder.Services.AddScoped<
    IUbicacionService,
    UbicacionService
>();

builder.Services.AddScoped<
    IAsignacionActivoService,
    AsignacionActivoService
>();

builder.Services.AddScoped<
    IHistorialActivoService,
    HistorialActivoService
>();

// ==========================================
// 9. SERVICIOS COMPARTIDOS
// ==========================================

builder.Services.AddScoped<
    IPasswordHasher<Usuario>,
    PasswordHasher<Usuario>
>();

builder.Services.AddScoped<
    IAuthService,
    AuthService
>();

builder.Services.AddScoped<
    IPersonalService,
    PersonalService
>();

builder.Services.AddScoped<
    IUsuarioAdminService,
    UsuarioAdminService
>();

// ==========================================
// 10. CONSTRUIR APLICACION
// ==========================================

var app = builder.Build();

// ==========================================
// INICIALIZAR ADMINISTRADOR TEMPORAL
// ==========================================

if (app.Environment.IsDevelopment() &&
    app.Configuration.GetValue<bool>("BootstrapAdmin:Enabled"))
{
    await DevelopmentAdminSeeder.CrearUsuarioTemporalAsync(
        app.Services,
        app.Configuration
    );
}

// ==========================================
// 11. SWAGGER
// ==========================================

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// ==========================================
// 12. MIDDLEWARE
// ==========================================

app.UseHttpsRedirection();

app.UseRouting();

if (app.Environment.IsDevelopment())
{
    app.UseCors("FrontendDevelopment");
}

app.UseAuthentication();

app.UseAuthorization();

// ==========================================
// 13. CONTROLADORES
// ==========================================

app.MapControllers();

app.Run();
