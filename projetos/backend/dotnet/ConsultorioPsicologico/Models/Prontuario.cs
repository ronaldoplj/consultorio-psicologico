using System.ComponentModel.DataAnnotations;

namespace ConsultorioPsicologico.Models
{
    public class Prontuario
    {
        public int Id { get; set; }
        
        public int PacienteId { get; set; }
        public Paciente Paciente { get; set; } = null!;
        
        public DateTime DataCriacao { get; set; } = DateTime.Now;
        
        // Controle de preenchimento colaborativo
        public DateTime? DataPreenchimentoPaciente { get; set; }
        public bool PacientePreencheuAnamnese { get; set; } = false;
        public bool RecepcionistaValidouDados { get; set; } = false;
        public bool MedicoRevisouProntuario { get; set; } = false;
        
        // Status do prontuário
        public StatusProntuario Status { get; set; } = StatusProntuario.Criado;
        
        // Anamnese Digital
        public string? QueixaPrincipal { get; set; }
        public string? HistoriaDoencaAtual { get; set; }
        public string? HistoricoFamiliar { get; set; }
        public string? HistoricoMedico { get; set; }
        public string? MedicamentosUso { get; set; }
        public string? HistoricoSocial { get; set; }
        public string? ObjetivosTherapia { get; set; }
        
        // Campos preenchidos pelo paciente
        public string? SintomasAtuais { get; set; }
        public string? ExpectativasConsulta { get; set; }
        public string? InformacoesAdicionaisPaciente { get; set; }
        public int? EscalaDor { get; set; } // 1-10
        public string? MedicamentosAtuaisPaciente { get; set; }
        
        // Campos preenchidos pela recepcionista
        public string? ObservacoesRecepcionista { get; set; }
        public string? ContatoEmergencia { get; set; }
        public string? TelefoneEmergencia { get; set; }
        
        // Relacionamentos
        public List<SessaoTerapia> Sessoes { get; set; } = new List<SessaoTerapia>();
        public List<AnexoProntuario> Anexos { get; set; } = new List<AnexoProntuario>();
    }
    
    public class SessaoTerapia
    {
        public int Id { get; set; }
        
        public int ProntuarioId { get; set; }
        public Prontuario Prontuario { get; set; } = null!;
        
        public DateTime DataSessao { get; set; }
        
        public int NumeroSessao { get; set; }
        
        public string? ResumoSessao { get; set; }
        
        public string? ObjetivosSessao { get; set; }
        
        public string? TecnicasUtilizadas { get; set; }
        
        public string? ObservacoesPaciente { get; set; }
        
        public string? PlanoProximaSessao { get; set; }
        
        public string? AvaliacaoProgresso { get; set; }
        
        public DateTime DataRegistro { get; set; } = DateTime.Now;
    }
    
    public class AnexoProntuario
    {
        public int Id { get; set; }
        
        public int ProntuarioId { get; set; }
        public Prontuario Prontuario { get; set; } = null!;
        
        public string NomeArquivo { get; set; } = string.Empty;
        
        public string CaminhoArquivo { get; set; } = string.Empty;
        
        public string TipoArquivo { get; set; } = string.Empty;
        
        public long TamanhoArquivo { get; set; }
        
        public string? Descricao { get; set; }
        
        public TipoAnexo Tipo { get; set; }
        
        public DateTime DataUpload { get; set; } = DateTime.Now;
    }
    
    public enum TipoAnexo
    {
        Teste,
        Avaliacao,
        Laudo,
        Documento,
        Imagem,
        Outro
    }
    
    public enum StatusProntuario
    {
        Criado = 1,
        AguardandoPaciente = 2,
        PacientePreencheu = 3,
        ValidadoRecepcionista = 4,
        ProntoConsulta = 5,
        EmConsulta = 6,
        Finalizado = 7
    }
}