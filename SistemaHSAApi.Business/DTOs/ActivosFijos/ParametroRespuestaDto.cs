
namespace SistemaHSAApi.Business.DTOs.ActivosFijos;

public class ParametroRespuestaDto
{
    public int IdParametro { get; set; }

    // Identificador del parametro padre
    // Null cuando sea un parametro principal
    public int? IdParametroPadre { get; set; }

    public string Codigo { get; set; } = string.Empty;

    public string Nombre { get; set; } = string.Empty;

    public string? Descripcion { get; set; }

    public int Orden { get; set; }

    public bool Activo { get; set; }
}
