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
        "La configuracion JWT de Issuer y Audience es obligatoria."
    );
}

// Registrar configuracion JWT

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
                "Ingrese el token JWT obtenido al iniciar sesion.",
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
    });

builder.Services.AddAuthorization();

// ==========================================
// 4.1. CONFIGURACION CORS - FRONTEND REACT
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

// REPOSITORIO DE PERSONAL

builder.Services.AddScoped<
    IPersonalRepository,
    PersonalRepository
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

// PasswordHasher para proteger contrasenas

builder.Services.AddScoped<
    IPasswordHasher<Usuario>,
    PasswordHasher<Usuario>
>();

// Servicio de autenticacion

builder.Services.AddScoped<
    IAuthService,
    AuthService
>();

// Servicio de consulta de personal

builder.Services.AddScoped<
    IPersonalService,
    PersonalService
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
// 11. CONFIGURACION DE SWAGGER
// ==========================================

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// ==========================================
// 12. MIDDLEWARE
// ==========================================

// Redireccionar solicitudes a HTTPS

app.UseHttpsRedirection();

// Configurar enrutamiento

app.UseRouting();

// Permitir comunicacion con React
// Unicamente durante el desarrollo

if (app.Environment.IsDevelopment())
{
    app.UseCors("FrontendDevelopment");
}

// Autenticacion JWT

app.UseAuthentication();

// Autorizacion por roles y permisos

app.UseAuthorization();

// ==========================================
// 13. MAPEAR CONTROLADORES
// ==========================================

app.MapControllers();

app.Run();