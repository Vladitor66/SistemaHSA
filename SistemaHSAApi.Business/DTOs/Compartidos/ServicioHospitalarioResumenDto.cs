
namespace SistemaHSAApi.Business.DTOs.Compartidos;

public class ServicioHospitalarioResumenDto
{
    public int IdServicio { get; set; }

    public string NombreServicio { get; set; } = string.Empty;

    public string? Descripcion { get; set; }

    public bool Activo { get; set; }
}
