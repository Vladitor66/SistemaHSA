
namespace SistemaHSAApi.Business.DTOs.ActivosFijos;

public class ActivoFijoRespuestaDto
{
    public string CodigoInstitucional { get; set; } = string.Empty;

    public string TokenQr { get; set; } = string.Empty;

    public DateOnly FechaAdquisicion { get; set; }

    public string? NumeroSerie { get; set; }

    public string Descripcion { get; set; } = string.Empty;

    public string? Marca { get; set; }

    public string? Modelo { get; set; }

    public string? Capacidad { get; set; }

    // Categoria
    public int IdCategoria { get; set; }

    public string Categoria { get; set; } = string.Empty;

    // Tipo de mobiliario
    public int? IdTipoMobiliario { get; set; }

    public string? TipoMobiliario { get; set; }

    // Estado
    public int IdEstado { get; set; }

    public string Estado { get; set; } = string.Empty;

    // Ubicacion
    public int IdUbicacion { get; set; }

    public string CodigoUbicacion { get; set; } = string.Empty;

    public string Ubicacion { get; set; } = string.Empty;

    // Fuente de financiamiento
    public int? IdFuenteFinanciamiento { get; set; }

    public string? FuenteFinanciamiento { get; set; }

    public string? Observaciones { get; set; }

    public DateTime? FechaModificacion { get; set; }

    public int? IdUsuarioModificacion { get; set; }
}
