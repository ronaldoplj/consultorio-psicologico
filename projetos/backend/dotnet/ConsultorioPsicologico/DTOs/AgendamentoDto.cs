using ConsultorioPsicologico.Models;
using System.ComponentModel.DataAnnotations;

namespace ConsultorioPsicologico.DTOs
{
    public class CriarAgendamentoDto
    {
        [Required]
        public int PacienteId { get; set; }
        
        [Required]
        public DateTime DataHora { get; set; }
        
        public int DuracaoMinutos { get; set; } = 50;
        
        public string? Observacoes { get; set; }
        
        // Sessões recorrentes
        public bool SessaoRecorrente { get; set; } = false;
        public TipoRecorrencia? TipoRecorrencia { get; set; }
        public DateTime? DataFimRecorrencia { get; set; }
    }
    
    public class RemarcarAgendamentoDto
    {
        [Required]
        public DateTime NovaDataHora { get; set; }
        
        public string? Motivo { get; set; }
    }
    
    public class AlterarStatusDto
    {
        [Required]
        public StatusAgendamento Status { get; set; }
        
        public string? Observacoes { get; set; }
    }
    
    public class CheckinDto
    {
        public DateTime? HorarioChegada { get; set; }
    }
    
    public class CriarAgendamentoCalendarioDto
    {
        public int PacienteId { get; set; }
        public int MedicoId { get; set; }
        public DateTime DataHora { get; set; }
        public int Duracao { get; set; } = 60;
        public int Status { get; set; } = 1;
        public string? Observacoes { get; set; }
        public string? TipoConsulta { get; set; }
    }

    public class AtualizarAgendamentoCalendarioDto
    {
        public int? PacienteId { get; set; }
        public int? MedicoId { get; set; }
        public DateTime? DataHora { get; set; }
        public int? Duracao { get; set; }
        public int? Status { get; set; }
        public string? Observacoes { get; set; }
        public string? TipoConsulta { get; set; }
    }
}