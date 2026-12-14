
using System.ComponentModel.DataAnnotations;

namespace SistemaHSAApi.Business.DTOs.ActivosFijos;

public class ActualizarParametroDto
{
    // Identificador del parametro padre
    // Null cuando sea un parametro principal
    [Range(1, int.MaxValue)]
    public int? IdParametroPadre { get; set; }

    [Required(ErrorMessage = "El codigo es obligatorio.")]
    [StringLength(50)]
    public string Codigo { get; set; } = string.Empty;

    [Required(ErrorMessage = "El nombre es obligatorio.")]
    [StringLength(100)]
    public string Nombre { get; set; } = string.Empty;

    [StringLength(250)]
    public string? Descripcion { get; set; }

    [Range(0, int.MaxValue)]
    public int Orden { get; set; }

    public bool Activo { get; set; }
}
