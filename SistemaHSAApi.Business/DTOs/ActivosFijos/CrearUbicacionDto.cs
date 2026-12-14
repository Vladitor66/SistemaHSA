
using System.ComponentModel.DataAnnotations;

namespace SistemaHSAApi.Business.DTOs.ActivosFijos;

public class CrearUbicacionDto
{
    [Required(ErrorMessage = "El codigo de ubicacion es obligatorio.")]
    public string CodigoUbicacion { get; set; } = string.Empty;

    [Required(ErrorMessage = "Debe seleccionar un area.")]
    [Range(1, int.MaxValue)]
    public int IdArea { get; set; }

    [Required(ErrorMessage = "El nombre de la ubicacion es obligatorio.")]
    public string NombreUbicacion { get; set; } = string.Empty;

    public string? Descripcion { get; set; }
}
