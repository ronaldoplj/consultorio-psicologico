using System.ComponentModel.DataAnnotations;

namespace ConsultorioPsicologico.Models
{
    public class Permissao
    {
        public int Id { get; set; }
        
        public TipoUsuario TipoUsuario { get; set; }
        
        // Permissões Agenda
        public bool PodeVerAgenda { get; set; } = false;
        public bool PodeEditarAgenda { get; set; } = false;
        public bool PodeCriarAgendamento { get; set; } = false;
        
        // Permissões Paciente
        public bool PodeVerPacientes { get; set; } = false;
        public bool PodeCadastrarPaciente { get; set; } = false;
        public bool PodeEditarPaciente { get; set; } = false;
        
        // Permissões Prontuário
        public bool PodeVerProntuario { get; set; } = false;
        public bool PodeEditarProntuario { get; set; } = false;
        public bool PodeCriarSessao { get; set; } = false;
        
        // Permissões Relatórios
        public bool PodeVerRelatorios { get; set; } = false;
        public bool PodeVerDashboard { get; set; } = false;
        
        // Permissões Sistema
        public bool PodeGerenciarUsuarios { get; set; } = false;
        public bool PodeConfigurarSistema { get; set; } = false;
        
        public DateTime DataCriacao { get; set; } = DateTime.Now;
        public bool Ativo { get; set; } = true;
    }
    
    // Classe estática para definir permissões padrão
    public static class PermissoesDefault
    {
        public static Permissao GetPermissaoPadrao(TipoUsuario tipoUsuario)
        {
            return tipoUsuario switch
            {
                TipoUsuario.Paciente => new Permissao
                {
                    TipoUsuario = TipoUsuario.Paciente,
                    // Paciente só pode ver seus próprios dados
                    PodeVerPacientes = false, // Implementar lógica para "próprios dados"
                    PodeEditarPaciente = false // Campos limitados
                },
                
                TipoUsuario.Recepcionista => new Permissao
                {
                    TipoUsuario = TipoUsuario.Recepcionista,
                    // Recepcionista - foco em agenda e cadastro
                    PodeVerAgenda = true,
                    PodeEditarAgenda = true,
                    PodeCriarAgendamento = true,
                    PodeVerPacientes = true,
                    PodeCadastrarPaciente = true,
                    PodeEditarPaciente = true, // Só dados básicos
                    PodeVerDashboard = true
                },
                
                TipoUsuario.Doutor => new Permissao
                {
                    TipoUsuario = TipoUsuario.Doutor,
                    // Doutor - acesso completo aos seus pacientes
                    PodeVerAgenda = true,
                    PodeEditarAgenda = true,
                    PodeCriarAgendamento = true,
                    PodeVerPacientes = true,
                    PodeCadastrarPaciente = true,
                    PodeEditarPaciente = true,
                    PodeVerProntuario = true,
                    PodeEditarProntuario = true,
                    PodeCriarSessao = true,
                    PodeVerRelatorios = true,
                    PodeVerDashboard = true
                },
                
                TipoUsuario.Administrador => new Permissao
                {
                    TipoUsuario = TipoUsuario.Administrador,
                    // Administrador - acesso total
                    PodeVerAgenda = true,
                    PodeEditarAgenda = true,
                    PodeCriarAgendamento = true,
                    PodeVerPacientes = true,
                    PodeCadastrarPaciente = true,
                    PodeEditarPaciente = true,
                    PodeVerProntuario = true,
                    PodeEditarProntuario = true,
                    PodeCriarSessao = true,
                    PodeVerRelatorios = true,
                    PodeVerDashboard = true,
                    PodeGerenciarUsuarios = true,
                    PodeConfigurarSistema = true
                },
                
                _ => new Permissao { TipoUsuario = tipoUsuario }
            };
        }
    }
}