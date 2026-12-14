
using System.ComponentModel.DataAnnotations;

namespace SistemaHSAApi.Business.DTOs.ActivosFijos;

public class ActualizarUbicacionDto
{
    [Required(ErrorMessage = "El codigo de ubicacion es obligatorio.")]
    [StringLength(30)]
    public string CodigoUbicacion { get; set; } = string.Empty;

    [Required(ErrorMessage = "Debe seleccionar un area.")]
    [Range(1, int.MaxValue)]
    public int IdArea { get; set; }

    [Required(ErrorMessage = "El nombre de la ubicacion es obligatorio.")]
    [StringLength(100)]
    public string NombreUbicacion { get; set; } = string.Empty;

    [StringLength(250)]
    public string? Descripcion { get; set; }

    public bool Activo { get; set; }
}
