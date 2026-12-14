
namespace SistemaHSAApi.Business.DTOs.ActivosFijos;

public class DetalleAsignacionActivoRespuestaDto
{
    public int IdDetalleAsignacion { get; set; }

    public int IdAsignacion { get; set; }

    public string CodigoInstitucional { get; set; } = string.Empty;

    public DateTime? FechaDevolucionPrevista { get; set; }

    public DateTime? FechaDevolucion { get; set; }

    public int? IdUsuarioDevolucion { get; set; }

    public int IdUsuarioRegistro { get; set; }

    public string EstadoDetalle { get; set; } = string.Empty;

    public string? Observaciones { get; set; }

    public DateTime? FechaModificacion { get; set; }

    public int? IdUsuarioModificacion { get; set; }
}
