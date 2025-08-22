using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ConsultorioPsicologico.Middleware;
using ConsultorioPsicologico.Services;
using ConsultorioPsicologico.Models;

namespace ConsultorioPsicologico.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class TestePermissaoController : ControllerBase
    {
        private readonly IPermissaoService _permissaoService;

        public TestePermissaoController(IPermissaoService permissaoService)
        {
            _permissaoService = permissaoService;
        }

        [HttpGet("meu-perfil")]
        public ActionResult GetMeuPerfil()
        {
            var tipoUsuario = _permissaoService.GetTipoUsuarioFromClaims(User);
            var usuarioId = _permissaoService.GetUsuarioIdFromClaims(User);

            return Ok(new
            {
                UsuarioId = usuarioId,
                TipoUsuario = tipoUsuario?.ToString(),
                Email = User.FindFirst("email")?.Value
            });
        }

        [HttpGet("teste-recepcionista")]
        [RequirePermissao("PodeVerPacientes")]
        public ActionResult TesteRecepcionista()
        {
            return Ok(new { Mensagem = "Acesso liberado para Recepcionista!" });
        }

        [HttpGet("teste-doutor")]
        [RequirePermissao("PodeCriarSessao")]
        public ActionResult TesteDoutor()
        {
            return Ok(new { Mensagem = "Acesso liberado para Doutor!" });
        }

        [HttpGet("teste-admin")]
        [RequirePermissao("PodeGerenciarUsuarios")]
        public ActionResult TesteAdmin()
        {
            return Ok(new { Mensagem = "Acesso liberado para Administrador!" });
        }

        [HttpGet("minhas-permissoes")]
        public ActionResult GetMinhasPermissoes()
        {
            var tipoUsuario = _permissaoService.GetTipoUsuarioFromClaims(User);
            if (!tipoUsuario.HasValue)
            {
                return BadRequest("Tipo de usuário não encontrado");
            }

            var permissoes = PermissoesDefault.GetPermissaoPadrao(tipoUsuario.Value);
            
            return Ok(new
            {
                TipoUsuario = tipoUsuario.ToString(),
                Permissoes = new
                {
                    permissoes.PodeVerAgenda,
                    permissoes.PodeEditarAgenda,
                    permissoes.PodeCriarAgendamento,
                    permissoes.PodeVerPacientes,
                    permissoes.PodeCadastrarPaciente,
                    permissoes.PodeEditarPaciente,
                    permissoes.PodeVerProntuario,
                    permissoes.PodeEditarProntuario,
                    permissoes.PodeCriarSessao,
                    permissoes.PodeVerRelatorios,
                    permissoes.PodeVerDashboard,
                    permissoes.PodeGerenciarUsuarios,
                    permissoes.PodeConfigurarSistema
                }
            });
        }
    }
}