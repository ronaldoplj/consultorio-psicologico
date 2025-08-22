using System.ComponentModel.DataAnnotations;

namespace ConsultorioPsicologico.Models
{
    public class Paciente
    {
        public int Id { get; set; }
        
        [Required]
        public string Nome { get; set; } = string.Empty;
        
        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;
        
        public string Telefone { get; set; } = string.Empty;
        
        public DateTime DataNascimento { get; set; }
        
        public string CPF { get; set; } = string.Empty;
        
        public string Endereco { get; set; } = string.Empty;
        
        public string Profissao { get; set; } = string.Empty;
        
        public string EstadoCivil { get; set; } = string.Empty;
        
        public DateTime DataCadastro { get; set; } = DateTime.Now;
        
        public bool Ativo { get; set; } = true;
        
        // Autenticação
        public string? SenhaHash { get; set; }
        public bool PrimeiroAcesso { get; set; } = true;
        public DateTime? DataUltimoLogin { get; set; }
        
        // Configurações de lembrete
        public bool ReceberLembretes { get; set; } = true;
        public int HorasAntecedenciaLembrete { get; set; } = 24;
        
        // Relacionamentos
        public List<Agendamento> Agendamentos { get; set; } = new List<Agendamento>();
        public List<Prontuario> Prontuarios { get; set; } = new List<Prontuario>();
    }
}