
using System.Collections.Generic;

namespace SistemaHSAApi.Business.DTOs.ActivosFijos;

public class AsignacionActivoRespuestaDto
{
    public int IdAsignacion { get; set; }

    public string NumeroAsignacion { get; set; } = string.Empty;

    public int IdPersonal { get; set; }

    public int IdUsuarioRegistro { get; set; }

    public DateTime FechaAsignacion { get; set; }

    public DateTime? FechaActa { get; set; }

    public string? NumeroActa { get; set; }

    public string? ArchivoActaPdf { get; set; }

    public string EstadoAsignacion { get; set; } = string.Empty;

    public string? Observaciones { get; set; }

    public DateTime? FechaModificacion { get; set; }

    public int? IdUsuarioModificacion { get; set; }

    // Bienes incluidos en la asignacion
    public List<DetalleAsignacionActivoRespuestaDto> Detalles { get; set; }
        = new();
}
