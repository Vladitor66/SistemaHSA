
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

using SistemaHSAApi.Data.Data;
using SistemaHSAApi.Data.Models;

namespace SistemaHSA.Infrastructure.Seed;

public static class DevelopmentAdminSeeder
{
    public static async Task CrearUsuarioTemporalAsync(
        IServiceProvider services,
        IConfiguration configuration,
        CancellationToken cancellationToken = default)
    {
        var configuracion =
            configuration.GetSection("BootstrapAdmin");

        if (!configuracion.GetValue<bool>("Enabled"))
        {
            return;
        }

        string ci = configuracion["Ci"]?.Trim() ?? "";
        string nombres = configuracion["Nombres"]?.Trim() ?? "";
        string apellidos = configuracion["Apellidos"]?.Trim() ?? "";
        string nombreUsuario =
            configuracion["NombreUsuario"]?.Trim() ?? "";
        string clave = configuracion["Clave"] ?? "";
        string rol = configuracion["Rol"] ?? "ADMINISTRADOR";

        // 1. Validar configuracion
        if (string.IsNullOrWhiteSpace(ci) || ci.Length > 20 ||
            string.IsNullOrWhiteSpace(nombres) || nombres.Length > 100 ||
            string.IsNullOrWhiteSpace(apellidos) || apellidos.Length > 100 ||
            string.IsNullOrWhiteSpace(nombreUsuario) || nombreUsuario.Length > 50 ||
            string.IsNullOrWhiteSpace(rol) || rol.Length > 50 ||
            string.IsNullOrWhiteSpace(clave) || clave.Length < 12)
        {
            throw new InvalidOperationException(
                "La configuracion del administrador temporal es incompleta o invalida."
            );
        }

        // 2. Obtener dependencias
        using var scope = services.CreateScope();

        var context = scope.ServiceProvider
            .GetRequiredService<SistemaHSAContext>();

        var passwordHasher = scope.ServiceProvider
            .GetRequiredService<IPasswordHasher<Usuario>>();

        // 3. Comprobar si el usuario ya existe
        bool usuarioExiste = await context.Usuarios
            .AnyAsync(
                u => u.NombreUsuario == nombreUsuario,
                cancellationToken
            );

        if (usuarioExiste)
        {
            Console.WriteLine(
                "El usuario temporal ya existe. No se modificaron sus datos."
            );

            return;
        }

        // 4. Iniciar transaccion
        await using var transaction =
            await context.Database.BeginTransactionAsync(
                cancellationToken
            );

        // 5. Buscar o crear personal
        var personal = await context.Personals
            .FirstOrDefaultAsync(
                p => p.Ci == ci,
                cancellationToken
            );

        if (personal == null)
        {
            personal = new Personal
            {
                Ci = ci,
                Nombres = nombres,
                Apellidos = apellidos
            };

            await context.Personals.AddAsync(
                personal,
                cancellationToken
            );

            await context.SaveChangesAsync(
                cancellationToken
            );
        }

        // Comprobar que personal no tenga otra cuenta
        bool personalTieneUsuario = await context.Usuarios
            .AnyAsync(
                u => u.IdPersonal == personal.IdPersonal,
                cancellationToken
            );

        if (personalTieneUsuario)
        {
            throw new InvalidOperationException(
                "El registro de personal seleccionado ya tiene una cuenta de usuario."
            );
        }

        // 6. Crear usuario
        var usuario = new Usuario
        {
            IdPersonal = personal.IdPersonal,
            NombreUsuario = nombreUsuario,
            Rol = rol,
            Activo = true,
            FechaCreacion = DateTime.UtcNow
        };

        // Generar hash seguro
        usuario.ClaveHash = passwordHasher.HashPassword(
            usuario,
            clave
        );

        await context.Usuarios.AddAsync(
            usuario,
            cancellationToken
        );

        await context.SaveChangesAsync(
            cancellationToken
        );

        // 7. Confirmar transaccion
        await transaction.CommitAsync(
            cancellationToken
        );

        Console.WriteLine(
            $"Usuario temporal '{nombreUsuario}' creado correctamente."
        );

        Console.WriteLine(
            $"ID Usuario: {usuario.IdUsuario}"
        );

        Console.WriteLine(
            $"ID Personal: {personal.IdPersonal}"
        );
    }
}
