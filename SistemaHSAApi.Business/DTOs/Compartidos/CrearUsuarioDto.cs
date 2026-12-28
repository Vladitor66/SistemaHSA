
namespace SistemaHSAApi.Business.DTOs.Compartidos;

public class CrearUsuarioDto
{
    public int IdPersonal { get; set; }

    public string NombreUsuario { get; set; } = string.Empty;

    public string Clave { get; set; } = string.Empty;

    public string Rol { get; set; } = "TRABAJADOR";
}
