
using System.ComponentModel.DataAnnotations;

namespace SistemaHSAApi.Business.DTOs.ActivosFijos;

public class CrearActivoFijoDto
{
    [Required(ErrorMessage = "El codigo institucional es obligatorio.")]
    [StringLength(30)]
    public string CodigoInstitucional { get; set; } = string.Empty;

    [Required(ErrorMessage = "La fecha de adquisicion es obligatoria.")]
    public DateOnly FechaAdquisicion { get; set; }

    [StringLength(100)]
    public string? NumeroSerie { get; set; }

    [Required(ErrorMessage = "La descripcion es obligatoria.")]
    [StringLength(250)]
    public string Descripcion { get; set; } = string.Empty;

    [StringLength(100)]
    public string? Marca { get; set; }

    [StringLength(100)]
    public string? Modelo { get; set; }

    [StringLength(100)]
    public string? Capacidad { get; set; }

    [Required(ErrorMessage = "Debe seleccionar una categoria.")]
    [Range(1, int.MaxValue)]
    public int IdCategoria { get; set; }

    public int? IdTipoMobiliario { get; set; }

    [Required(ErrorMessage = "Debe seleccionar un estado.")]
    [Range(1, int.MaxValue)]
    public int IdEstado { get; set; }

    [Required(ErrorMessage = "Debe seleccionar una ubicacion.")]
    [Range(1, int.MaxValue)]
    public int IdUbicacion { get; set; }

    public int? IdFuenteFinanciamiento { get; set; }

    [StringLength(500)]
    public string? Observaciones { get; set; }
}
