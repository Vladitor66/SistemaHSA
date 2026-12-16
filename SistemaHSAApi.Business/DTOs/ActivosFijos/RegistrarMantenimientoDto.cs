
using System.ComponentModel.DataAnnotations;

namespace SistemaHSAApi.Business.DTOs.ActivosFijos;

public class RegistrarMantenimientoDto
{
    [Required(ErrorMessage = "El codigo institucional es obligatorio.")]
    [StringLength(30)]
    public string CodigoInstitucional { get; set; } = string.Empty;

    [Required(ErrorMessage = "Debe seleccionar el tipo de mantenimiento.")]
    [Range(1, int.MaxValue)]
    public int IdTipoMantenimiento { get; set; }

    [Required(ErrorMessage = "El diagnostico es obligatorio.")]
    [StringLength(500)]
    public string Diagnostico { get; set; } = string.Empty;

    [Required(ErrorMessage = "El responsable tecnico es obligatorio.")]
    [StringLength(150)]
    public string ResponsableMantenimiento { get; set; } = string.Empty;

    [StringLength(500)]
    public string? Observaciones { get; set; }
}
