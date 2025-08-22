using ConsultorioPsicologico.Models;
using System.Security.Claims;

namespace ConsultorioPsicologico.Services
{
    public interface IPermissaoService
    {
        bool UsuarioTemPermissao(ClaimsPrincipal user, string permissao);
        TipoUsuario? GetTipoUsuarioFromClaims(ClaimsPrincipal user);
        int? GetUsuarioIdFromClaims(ClaimsPrincipal user);
    }

    public class PermissaoService : IPermissaoService
    {
        public bool UsuarioTemPermissao(ClaimsPrincipal user, string permissao)
        {
            var tipoUsuario = GetTipoUsuarioFromClaims(user);
            if (!tipoUsuario.HasValue)
                return false;

            var permissoesPadrao = PermissoesDefault.GetPermissaoPadrao(tipoUsuario.Value);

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

        public TipoUsuario? GetTipoUsuarioFromClaims(ClaimsPrincipal user)
        {
            var tipoUsuarioClaim = user.FindFirst("tipo")?.Value;
            if (Enum.TryParse<TipoUsuario>(tipoUsuarioClaim, out var tipoUsuario))
                return tipoUsuario;
            
            return null;
        }

        public int? GetUsuarioIdFromClaims(ClaimsPrincipal user)
        {
            var userIdClaim = user.FindFirst("id")?.Value;
            if (int.TryParse(userIdClaim, out var userId))
                return userId;
            
            return null;
        }
    }
}