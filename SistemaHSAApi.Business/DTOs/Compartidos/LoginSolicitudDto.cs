
using System.ComponentModel.DataAnnotations;

namespace SistemaHSAApi.Business.DTOs.Compartidos;

public class LoginSolicitudDto
{
    [Required(ErrorMessage = "El nombre de usuario es obligatorio.")]
    [StringLength(50)]
    public string NombreUsuario { get; set; } = string.Empty;

    [Required(ErrorMessage = "La contraseña es obligatoria.")]
    [StringLength(100, MinimumLength = 8)]
    public string Clave { get; set; } = string.Empty;
}
