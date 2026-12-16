
using System.ComponentModel.DataAnnotations;

namespace SistemaHSAApi.Business.DTOs.ActivosFijos;

public class TrasladarActivoDto
{
    [Required(ErrorMessage = "La ubicacion de destino es obligatoria.")]
    [Range(1, int.MaxValue,
        ErrorMessage = "La ubicacion de destino no es valida.")]
    public int IdUbicacionDestino { get; set; }

    [Required(ErrorMessage = "El motivo del traslado es obligatorio.")]
    [StringLength(500)]
    public string Motivo { get; set; } = string.Empty;

    [StringLength(500)]
    public string? Observaciones { get; set; }
}
