
namespace SistemaHSAApi.Business.DTOs.ActivosFijos;

public class UbicacionRespuestaDto
{
    public int IdUbicacion { get; set; }

    public string CodigoUbicacion { get; set; } = string.Empty;

    public int IdArea { get; set; }

    public string NombreArea { get; set; } = string.Empty;

    public int IdServicio { get; set; }

    public string NombreServicio { get; set; } = string.Empty;

    public string NombreUbicacion { get; set; } = string.Empty;

    public string? Descripcion { get; set; }

    public bool Activo { get; set; }

    public DateTime? FechaModificacion { get; set; }

    public int? IdUsuarioModificacion { get; set; }
}
