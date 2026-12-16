
using System.ComponentModel.DataAnnotations;

namespace SistemaHSAApi.Business.DTOs.ActivosFijos;

public class FinalizarMantenimientoDto
{
    [Required(ErrorMessage = "El trabajo realizado es obligatorio.")]
    [StringLength(1000)]
    public string TrabajoRealizado { get; set; } = string.Empty;

    [Required(ErrorMessage = "El responsable tecnico es obligatorio.")]
    [StringLength(150)]
    public string ResponsableMantenimiento { get; set; } = string.Empty;

    [Range(typeof(decimal), "0", "9999999999")]
    public decimal? Costo { get; set; }

    [StringLength(500)]
    public string? Observaciones { get; set; }
}
