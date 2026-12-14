
namespace SistemaHSAApi.Business.DTOs.ActivosFijos;

public class AreaRespuestaDto
{
    public int IdArea { get; set; }

    public int IdServicio { get; set; }

    public string NombreServicio { get; set; } = string.Empty;

    public string NombreArea { get; set; } = string.Empty;

    public string? Descripcion { get; set; }

    public bool Activo { get; set; }

    public DateTime? FechaModificacion { get; set; }

    public int? IdUsuarioModificacion { get; set; }
}
