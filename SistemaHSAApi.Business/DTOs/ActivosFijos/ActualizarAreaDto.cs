
using System.ComponentModel.DataAnnotations;

namespace SistemaHSAApi.Business.DTOs.ActivosFijos;

public class ActualizarAreaDto
{
    [Required(ErrorMessage = "Debe seleccionar un servicio hospitalario.")]
    [Range(1, int.MaxValue)]
    public int IdServicio { get; set; }

    [Required(ErrorMessage = "El nombre del area es obligatorio.")]
    [StringLength(100)]
    public string NombreArea { get; set; } = string.Empty;

    [StringLength(250)]
    public string? Descripcion { get; set; }

    public bool Activo { get; set; }
}
