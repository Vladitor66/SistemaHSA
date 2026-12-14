
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace SistemaHSAApi.Business.DTOs.ActivosFijos;

public class CrearAsignacionActivoDto
{
    [Required(ErrorMessage = "El numero de asignacion es obligatorio.")]
    public string NumeroAsignacion { get; set; } = string.Empty;

    [Required(ErrorMessage = "Debe seleccionar un trabajador.")]
    [Range(1, int.MaxValue)]
    public int IdPersonal { get; set; }

    [Required(ErrorMessage = "La fecha de asignacion es obligatoria.")]
    public DateTime FechaAsignacion { get; set; }

    public DateTime? FechaActa { get; set; }

    public string? NumeroActa { get; set; }

    public string? ArchivoActaPdf { get; set; }

    [Required(ErrorMessage = "El estado de la asignacion es obligatorio.")]
    public string EstadoAsignacion { get; set; } = string.Empty;

    public string? Observaciones { get; set; }

    [Required(ErrorMessage = "Debe agregar al menos un activo.")]
    [MinLength(1, ErrorMessage = "La asignacion debe contener al menos un activo.")]
    public List<CrearDetalleAsignacionActivoDto> Detalles { get; set; }
        = new();
}
