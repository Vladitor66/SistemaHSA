
namespace SistemaHSAApi.Business.DTOs.Compartidos;

public class PersonalResumenDto
{
    public int IdPersonal { get; set; }

    public string Ci { get; set; } = string.Empty;

    public string Nombres { get; set; } = string.Empty;

    public string Apellidos { get; set; } = string.Empty;

    public string? Cargo { get; set; }

    public string? Especialidad { get; set; }

    public int? IdServicio { get; set; }

    public string? NombreServicio { get; set; }

    public string? Estado { get; set; }

    public DateOnly? FechaRegistro { get; set; }

    public string? CodigoBiometrico { get; set; }

    public bool TieneCuentaUsuario { get; set; }
}
