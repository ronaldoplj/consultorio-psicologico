using ConsultorioPsicologico.Models;

namespace ConsultorioPsicologico.DTOs
{
    public class LoginDto
    {
        public string Email { get; set; } = string.Empty;
        public string Senha { get; set; } = string.Empty;
    }
    
    public class LoginResponseDto
    {
        public string Token { get; set; } = string.Empty;
        public TipoUsuario TipoUsuario { get; set; }
        public int UsuarioId { get; set; }
        public string Nome { get; set; } = string.Empty;
        public int? PacienteId { get; set; }
        public int? PsicologoId { get; set; }
    }
    
    public class CriarUsuarioDto
    {
        public string Email { get; set; } = string.Empty;
        public string Senha { get; set; } = string.Empty;
        public TipoUsuario Tipo { get; set; }
        public int? PacienteId { get; set; }
        public int? PsicologoId { get; set; }
        
        // Para funcionários (Recepcionista/Administrador)
        public string? NomeCompleto { get; set; }
        public string? Telefone { get; set; }
        public string? Cargo { get; set; }
    }
}