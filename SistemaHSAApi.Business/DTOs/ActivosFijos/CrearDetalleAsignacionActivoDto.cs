
using System.ComponentModel.DataAnnotations;

namespace SistemaHSAApi.Business.DTOs.ActivosFijos;

public class CrearDetalleAsignacionActivoDto
{
    [Required(ErrorMessage = "Debe seleccionar un activo.")]
    [StringLength(30)]
    public string CodigoInstitucional { get; set; } = string.Empty;

    public DateTime? FechaDevolucionPrevista { get; set; }

    [StringLength(500)]
    public string? Observaciones { get; set; }
}
