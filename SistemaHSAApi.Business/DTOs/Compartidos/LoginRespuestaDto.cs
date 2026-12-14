
namespace SistemaHSAApi.Business.DTOs.Compartidos;

public class LoginRespuestaDto
{
    public string AccessToken { get; set; } = string.Empty;

    public string TokenType { get; set; } = "Bearer";

    public DateTime ExpiresAtUtc { get; set; }

    public int IdUsuario { get; set; }

    public int IdPersonal { get; set; }

    public string NombreUsuario { get; set; } = string.Empty;

    public string Rol { get; set; } = string.Empty;
}
