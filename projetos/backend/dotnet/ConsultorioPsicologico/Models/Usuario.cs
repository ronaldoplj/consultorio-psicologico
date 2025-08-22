using System.ComponentModel.DataAnnotations;

namespace ConsultorioPsicologico.Models
{
    public class Usuario
    {
        public int Id { get; set; }
        
        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;
        
        [Required]
        public string SenhaHash { get; set; } = string.Empty;
        
        [Required]
        public TipoUsuario Tipo { get; set; }
        
        // Se for paciente, referência ao paciente
        public int? PacienteId { get; set; }
        public Paciente? Paciente { get; set; }
        
        // Se for doutor, referência ao psicólogo
        public int? PsicologoId { get; set; }
        public Psicologo? Psicologo { get; set; }
        
        // Para funcionários (Recepcionista/Administrador)
        public string? NomeCompleto { get; set; }
        public string? Telefone { get; set; }
        public string? Cargo { get; set; }
        
        public DateTime DataCriacao { get; set; } = DateTime.Now;
        public DateTime? UltimoLogin { get; set; }
        public bool Ativo { get; set; } = true;
    }
    
    public enum TipoUsuario
    {
        Paciente = 1,
        Doutor = 2,
        Recepcionista = 3,
        Administrador = 4
    }
}