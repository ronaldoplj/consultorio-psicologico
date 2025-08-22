using System.ComponentModel.DataAnnotations;

namespace ConsultorioPsicologico.Models
{
    public class Agendamento
    {
        public int Id { get; set; }
        
        public int PacienteId { get; set; }
        public Paciente Paciente { get; set; } = null!;
        
        public int? PsicologoId { get; set; }
        public Psicologo? Psicologo { get; set; }
        
        public DateTime DataHora { get; set; }
        
        public int DuracaoMinutos { get; set; } = 50;
        
        public StatusAgendamento Status { get; set; } = StatusAgendamento.Agendado;
        
        public string? Observacoes { get; set; }
        
        public string? TipoConsulta { get; set; }
        
        // Sessões recorrentes
        public bool SessaoRecorrente { get; set; } = false;
        public TipoRecorrencia? TipoRecorrencia { get; set; }
        public DateTime? DataFimRecorrencia { get; set; }
        public int? AgendamentoPaiId { get; set; }
        public Agendamento? AgendamentoPai { get; set; }
        
        // Controle de faltas e remarcações
        public int NumeroTentativasRemarcacao { get; set; } = 0;
        public DateTime? DataUltimaRemarcacao { get; set; }
        public string? MotivoRemarcacao { get; set; }
        
        public DateTime DataCriacao { get; set; } = DateTime.Now;
        public DateTime? DataAlteracao { get; set; }
    }
    
    public enum StatusAgendamento
    {
        Agendado,
        Confirmado,
        Realizado,
        Cancelado,
        Faltou,
        Remarcado
    }
    
    public enum TipoRecorrencia
    {
        Semanal,
        Quinzenal,
        Mensal
    }
}