using System.ComponentModel.DataAnnotations;
using ConsultorioPsicologico.Models;

namespace ConsultorioPsicologico.DTOs
{
    // Login do paciente no portal (ANTIGO - para compatibilidade)
    public class LoginPortalPacienteDto
    {
        [Required(ErrorMessage = "CPF é obrigatório")]
        [StringLength(11, MinimumLength = 11, ErrorMessage = "CPF deve ter 11 dígitos")]
        public string CPF { get; set; } = string.Empty;
        
        [Required(ErrorMessage = "Data de nascimento é obrigatória")]
        public DateTime DataNascimento { get; set; }
        
        // Token de acesso único (opcional, para links seguros)
        public string? TokenAcesso { get; set; }
    }

    // Novo sistema: Login por email + senha
    public class LoginEmailSenhaDto
    {
        [Required(ErrorMessage = "Email é obrigatório")]
        [EmailAddress(ErrorMessage = "Formato de email inválido")]
        public string Email { get; set; } = string.Empty;
        
        [Required(ErrorMessage = "Senha é obrigatória")]
        public string Senha { get; set; } = string.Empty;
    }

    // Primeiro acesso: definir senha
    public class PrimeiroAcessoDto
    {
        [Required(ErrorMessage = "Email é obrigatório")]
        [EmailAddress(ErrorMessage = "Formato de email inválido")]
        public string Email { get; set; } = string.Empty;
        
        [Required(ErrorMessage = "CPF é obrigatório")]
        [StringLength(11, MinimumLength = 11, ErrorMessage = "CPF deve ter 11 dígitos")]
        public string CPF { get; set; } = string.Empty;
        
        [Required(ErrorMessage = "Data de nascimento é obrigatória")]
        public DateTime DataNascimento { get; set; }
        
        [Required(ErrorMessage = "Senha é obrigatória")]
        [StringLength(100, MinimumLength = 6, ErrorMessage = "Senha deve ter entre 6 e 100 caracteres")]
        public string Senha { get; set; } = string.Empty;
    }

    // Verificar se é primeiro acesso
    public class VerificarEmailDto
    {
        [Required(ErrorMessage = "Email é obrigatório")]
        [EmailAddress(ErrorMessage = "Formato de email inválido")]
        public string Email { get; set; } = string.Empty;
    }

    // Response para verificação de email
    public class VerificarEmailResponseDto
    {
        public bool PacienteExiste { get; set; }
        public bool PrimeiroAcesso { get; set; }
        public string? NomePaciente { get; set; }
    }

    // Cadastro completo para novos pacientes
    public class CadastroCompletoDto
    {
        [Required(ErrorMessage = "Nome é obrigatório")]
        [StringLength(200, ErrorMessage = "Nome deve ter no máximo 200 caracteres")]
        public string Nome { get; set; } = string.Empty;

        [Required(ErrorMessage = "Email é obrigatório")]
        [EmailAddress(ErrorMessage = "Formato de email inválido")]
        public string Email { get; set; } = string.Empty;
        
        [Required(ErrorMessage = "CPF é obrigatório")]
        [StringLength(11, MinimumLength = 11, ErrorMessage = "CPF deve ter 11 dígitos")]
        public string CPF { get; set; } = string.Empty;
        
        [Required(ErrorMessage = "Data de nascimento é obrigatória")]
        public DateTime DataNascimento { get; set; }
        
        [Required(ErrorMessage = "Telefone é obrigatório")]
        [Phone(ErrorMessage = "Formato de telefone inválido")]
        public string Telefone { get; set; } = string.Empty;
        
        [Required(ErrorMessage = "Senha é obrigatória")]
        [StringLength(100, MinimumLength = 6, ErrorMessage = "Senha deve ter entre 6 e 100 caracteres")]
        public string Senha { get; set; } = string.Empty;
    }

    // Response do login do portal
    public class LoginPortalResponseDto
    {
        public string Token { get; set; } = string.Empty;
        public int PacienteId { get; set; }
        public string NomePaciente { get; set; } = string.Empty;
        public bool ProntuarioJaPreenchido { get; set; }
        public DateTime? DataPreenchimento { get; set; }
        public StatusProntuario StatusProntuario { get; set; }
    }

    // Dados pessoais que o paciente pode confirmar/atualizar
    public class DadosPessoaisPacienteDto
    {
        [Required]
        [StringLength(200)]
        public string Nome { get; set; } = string.Empty;
        
        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;
        
        [Required]
        [Phone]
        public string Telefone { get; set; } = string.Empty;
        
        public string? Endereco { get; set; }
        public string? Profissao { get; set; }
        public string? EstadoCivil { get; set; }
        
        // Contato de emergência
        public string? ContatoEmergencia { get; set; }
        public string? TelefoneEmergencia { get; set; }
        
        // Preferências de lembrete
        public bool ReceberLembretes { get; set; } = true;
        public int HorasAntecedenciaLembrete { get; set; } = 24;
    }

    // Anamnese simplificada para o paciente preencher
    public class AnamnesePacienteDto
    {
        [Required(ErrorMessage = "Descreva brevemente o motivo da consulta")]
        [StringLength(1000)]
        public string QueixaPrincipal { get; set; } = string.Empty;
        
        [StringLength(2000)]
        public string? SintomasAtuais { get; set; }
        
        [StringLength(1000)]
        public string? HistoricoFamiliarBasico { get; set; }
        
        [StringLength(1000)]
        public string? MedicamentosAtuais { get; set; }
        
        [Range(0, 10, ErrorMessage = "Escala de 0 a 10")]
        public int? EscalaDor { get; set; }
        
        [StringLength(1000)]
        public string? ExpectativasConsulta { get; set; }
        
        [StringLength(2000)]
        public string? InformacoesAdicionais { get; set; }
    }

    // Questionário de triagem rápida
    public class QuestionarioTriagemDto
    {
        // Questões sim/não
        public bool TemHistoricoDepressao { get; set; }
        public bool TemHistoricoAnsiedade { get; set; }
        public bool FazTratamentoPsicologico { get; set; }
        public bool FazTratamentoPsiquiatrico { get; set; }
        public bool TemAlergiasMedicamentos { get; set; }
        
        // Detalhes se necessário
        public string? DetalhesAlergias { get; set; }
        public string? MedicamentosUso { get; set; }
        public string? TratamentosAnteriores { get; set; }
        
        // Escala de bem-estar (1-10)
        [Range(1, 10)]
        public int NivelBemEstar { get; set; } = 5;
        
        // Urgência (1-5, onde 5 = muito urgente)
        [Range(1, 5)]
        public int NivelUrgencia { get; set; } = 3;
    }

    // DTO completo para salvar tudo
    public class ProntuarioPortalDto
    {
        public DadosPessoaisPacienteDto DadosPessoais { get; set; } = new();
        public AnamnesePacienteDto Anamnese { get; set; } = new();
        public QuestionarioTriagemDto Triagem { get; set; } = new();
    }

    // Response com status do preenchimento
    public class StatusPreenchimentoDto
    {
        public StatusProntuario Status { get; set; }
        public bool DadosPessoaisCompletos { get; set; }
        public bool AnamneseCompleta { get; set; }
        public bool TriagemCompleta { get; set; }
        public DateTime? DataPreenchimento { get; set; }
        public DateTime? ProximaConsulta { get; set; }
        public string? MensagemStatus { get; set; }
    }

    // Para gerar link de acesso
    public class LinkAcessoPacienteDto
    {
        public int PacienteId { get; set; }
        public string TokenAcesso { get; set; } = string.Empty;
        public DateTime ValidoAte { get; set; }
        public string LinkCompleto { get; set; } = string.Empty;
    }
}