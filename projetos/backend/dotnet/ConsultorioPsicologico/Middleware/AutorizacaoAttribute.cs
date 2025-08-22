using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using ConsultorioPsicologico.Models;
using System.Security.Claims;

namespace ConsultorioPsicologico.Middleware
{
    [AttributeUsage(AttributeTargets.Method | AttributeTargets.Class)]
    public class RequirePermissaoAttribute : Attribute, IAuthorizationFilter
    {
        private readonly string _permissao;

        public RequirePermissaoAttribute(string permissao)
        {
            _permissao = permissao;
        }

        public void OnAuthorization(AuthorizationFilterContext context)
        {
            // Verificar se o usuário está autenticado
            if (!context.HttpContext.User.Identity?.IsAuthenticated ?? true)
            {
                context.Result = new UnauthorizedResult();
                return;
            }

            // Pegar o tipo de usuário do token
            var tipoUsuarioClaim = context.HttpContext.User.FindFirst("tipo")?.Value;
            if (!Enum.TryParse<TipoUsuario>(tipoUsuarioClaim, out var tipoUsuario))
            {
                context.Result = new ForbidResult();
                return;
            }

            // Verificar se o usuário tem a permissão necessária
            if (!TemPermissao(tipoUsuario, _permissao))
            {
                context.Result = new ForbidResult();
                return;
            }
        }

        private bool TemPermissao(TipoUsuario tipoUsuario, string permissao)
        {
            var permissoesPadrao = PermissoesDefault.GetPermissaoPadrao(tipoUsuario);

            return permissao switch
            {
                "PodeVerAgenda" => permissoesPadrao.PodeVerAgenda,
                "PodeEditarAgenda" => permissoesPadrao.PodeEditarAgenda,
                "PodeCriarAgendamento" => permissoesPadrao.PodeCriarAgendamento,
                "PodeVerPacientes" => permissoesPadrao.PodeVerPacientes,
                "PodeCadastrarPaciente" => permissoesPadrao.PodeCadastrarPaciente,
                "PodeEditarPaciente" => permissoesPadrao.PodeEditarPaciente,
                "PodeVerProntuario" => permissoesPadrao.PodeVerProntuario,
                "PodeEditarProntuario" => permissoesPadrao.PodeEditarProntuario,
                "PodeCriarSessao" => permissoesPadrao.PodeCriarSessao,
                "PodeVerRelatorios" => permissoesPadrao.PodeVerRelatorios,
                "PodeVerDashboard" => permissoesPadrao.PodeVerDashboard,
                "PodeGerenciarUsuarios" => permissoesPadrao.PodeGerenciarUsuarios,
                "PodeConfigurarSistema" => permissoesPadrao.PodeConfigurarSistema,
                _ => false
            };
        }
    }

    // Atributos específicos para facilitar o uso
    public class RequireDoutorAttribute : RequirePermissaoAttribute
    {
        public RequireDoutorAttribute() : base("Doutor") { }
    }

    public class RequireRecepcionistaAttribute : RequirePermissaoAttribute
    {
        public RequireRecepcionistaAttribute() : base("Recepcionista") { }
    }

    public class RequireAdministradorAttribute : RequirePermissaoAttribute
    {
        public RequireAdministradorAttribute() : base("Administrador") { }
    }
}