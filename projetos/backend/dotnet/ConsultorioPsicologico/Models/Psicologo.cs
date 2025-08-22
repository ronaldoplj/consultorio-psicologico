using System.ComponentModel.DataAnnotations;

namespace ConsultorioPsicologico.Models
{
    public class Psicologo
    {
        public int Id { get; set; }
        
        [Required]
        public string Nome { get; set; } = string.Empty;
        
        [Required]
        public string CRP { get; set; } = string.Empty;
        
        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;
        
        public string Telefone { get; set; } = string.Empty;
        
        public string Especializacoes { get; set; } = string.Empty;
        
        public string? Bio { get; set; }
        
        // Configurações de agenda
        public TimeSpan HorarioInicioTrabalho { get; set; } = new TimeSpan(8, 0, 0);
        public TimeSpan HorarioFimTrabalho { get; set; } = new TimeSpan(18, 0, 0);
        public int IntervaloSessaoMinutos { get; set; } = 50;
        public int IntervaloEntreSessionsMinutos { get; set; } = 10;
        
        public DateTime DataCadastro { get; set; } = DateTime.Now;
        
        public bool Ativo { get; set; } = true;
    }
}