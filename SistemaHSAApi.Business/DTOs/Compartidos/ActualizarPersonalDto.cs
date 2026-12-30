
namespace SistemaHSAApi.Business.DTOs.Compartidos;

public class ActualizarPersonalDto
{
    public string Ci { get; set; } = string.Empty;

    public string Nombres { get; set; } = string.Empty;

    public string Apellidos { get; set; } = string.Empty;

    public string? Cargo { get; set; }

    public string? Especialidad { get; set; }

    public int? IdServicio { get; set; }

    public string? CodigoBiometrico { get; set; }
}
