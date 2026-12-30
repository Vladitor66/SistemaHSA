
namespace SistemaHSAApi.Business.DTOs.Compartidos;

public class PersonalDisponibleUsuarioDto
{
    public int IdPersonal { get; set; }

    public string Ci { get; set; } = string.Empty;

    public string Nombres { get; set; } = string.Empty;

    public string Apellidos { get; set; } = string.Empty;

    public string? Cargo { get; set; }

    public string? Estado { get; set; }
}
