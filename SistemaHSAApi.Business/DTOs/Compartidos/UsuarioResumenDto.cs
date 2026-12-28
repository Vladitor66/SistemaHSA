
namespace SistemaHSAApi.Business.DTOs.Compartidos;

public class UsuarioResumenDto
{
    public int IdUsuario { get; set; }

    public int IdPersonal { get; set; }

    public string NombreUsuario { get; set; } = string.Empty;

    public string Rol { get; set; } = string.Empty;

    public bool Activo { get; set; }

    public DateTime FechaCreacion { get; set; }

    public string Ci { get; set; } = string.Empty;

    public string Nombres { get; set; } = string.Empty;

    public string Apellidos { get; set; } = string.Empty;

    public string? Cargo { get; set; }

    public string? EstadoPersonal { get; set; }
}
