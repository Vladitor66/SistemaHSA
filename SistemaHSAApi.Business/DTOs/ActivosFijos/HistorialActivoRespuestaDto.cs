
namespace SistemaHSAApi.Business.DTOs.ActivosFijos;

public class HistorialActivoRespuestaDto
{
    public int IdHistorial { get; set; }

    public string CodigoInstitucional { get; set; } = null!;

    public int IdUsuario { get; set; }

    public int IdTipoMovimiento { get; set; }

    public int? IdTipoMantenimiento { get; set; }

    public int? IdEstado { get; set; }

    public int? IdUbicacion { get; set; }

    public DateTime FechaMovimiento { get; set; }

    public string? Descripcion { get; set; }

    public string? ResponsableMantenimiento { get; set; }

    public decimal? Costo { get; set; }

    public string? Observaciones { get; set; }
}
