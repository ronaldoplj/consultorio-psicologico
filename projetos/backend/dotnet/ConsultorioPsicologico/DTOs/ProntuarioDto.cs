using ConsultorioPsicologico.Models;
using System.ComponentModel.DataAnnotations;

namespace ConsultorioPsicologico.DTOs
{
    public class AnamneseDto
    {
        public string? QueixaPrincipal { get; set; }
        public string? HistoriaDoencaAtual { get; set; }
        public string? HistoricoFamiliar { get; set; }
        public string? HistoricoMedico { get; set; }
        public string? MedicamentosUso { get; set; }
        public string? HistoricoSocial { get; set; }
        public string? ObjetivosTherapia { get; set; }
    }
    
    public class CriarSessaoDto
    {
        [Required]
        public DateTime DataSessao { get; set; }
        
        public string? ResumoSessao { get; set; }
        public string? ObjetivosSessao { get; set; }
        public string? TecnicasUtilizadas { get; set; }
        public string? ObservacoesPaciente { get; set; }
        public string? PlanoProximaSessao { get; set; }
        public string? AvaliacaoProgresso { get; set; }
    }
    
    public class AtualizarSessaoDto
    {
        public string? ResumoSessao { get; set; }
        public string? ObjetivosSessao { get; set; }
        public string? TecnicasUtilizadas { get; set; }
        public string? ObservacoesPaciente { get; set; }
        public string? PlanoProximaSessao { get; set; }
        public string? AvaliacaoProgresso { get; set; }
    }
    
    public class AdicionarAnexoDto
    {
        [Required]
        public IFormFile Arquivo { get; set; } = null!;
        
        public string? Descricao { get; set; }
        
        [Required]
        public TipoAnexo Tipo { get; set; }
    }
    
    public class HistoricoTratamentoDto
    {
        public string Paciente { get; set; } = string.Empty;
        public DateTime DataInicio { get; set; }
        public int TotalSessoes { get; set; }
        public DateTime? UltimaSessao { get; set; }
        public DateTime? ProximaSessao { get; set; }
        public string? QueixaPrincipal { get; set; }
        public string? ObjetivosTherapia { get; set; }
        public List<ResumoSessaoDto> Sessoes { get; set; } = new List<ResumoSessaoDto>();
        public int TotalAnexos { get; set; }
        public int TotalFaltas { get; set; }
        public int TotalRemarcacoes { get; set; }
    }
    
    public class ResumoSessaoDto
    {
        public int Id { get; set; }
        public int NumeroSessao { get; set; }
        public DateTime DataSessao { get; set; }
        public string? ResumoSessao { get; set; }
        public string? AvaliacaoProgresso { get; set; }
    }
}