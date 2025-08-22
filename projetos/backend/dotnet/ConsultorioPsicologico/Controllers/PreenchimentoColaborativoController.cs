using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ConsultorioPsicologico.Data;
using ConsultorioPsicologico.Models;
using ConsultorioPsicologico.DTOs;
using ConsultorioPsicologico.Middleware;
using ConsultorioPsicologico.Services;
using System.Security.Cryptography;
using System.Text;

namespace ConsultorioPsicologico.Controllers
{
    [ApiController]
    [Route("api/preenchimento")]
    [Authorize]
    public class PreenchimentoColaborativoController : ControllerBase
    {
        private readonly ConsultorioContext _context;
        private readonly ILogger<PreenchimentoColaborativoController> _logger;
        private readonly IEmailService _emailService;

        public PreenchimentoColaborativoController(ConsultorioContext context, ILogger<PreenchimentoColaborativoController> logger, IEmailService emailService)
        {
            _context = context;
            _logger = logger;
            _emailService = emailService;
        }

        /// <summary>
        /// [RECEPCIONISTA] Gerar link de acesso para paciente
        /// </summary>
        [HttpPost("gerar-link/{pacienteId}")]
        [RequirePermissao("PodeEditarPaciente")]
        public async Task<ActionResult<LinkAcessoPacienteDto>> GerarLinkAcesso(int pacienteId)
        {
            var paciente = await _context.Pacientes.FindAsync(pacienteId);
            if (paciente == null)
                return NotFound("Paciente não encontrado");

            // Gerar token único e seguro
            var tokenAcesso = GerarTokenSeguro();
            var validoAte = DateTime.Now.AddDays(7); // Válido por 7 dias

            // Criar ou atualizar prontuário
            var prontuario = await _context.Prontuarios
                .FirstOrDefaultAsync(p => p.PacienteId == pacienteId);

            if (prontuario == null)
            {
                prontuario = new Prontuario
                {
                    PacienteId = pacienteId,
                    Status = StatusProntuario.AguardandoPaciente
                };
                _context.Prontuarios.Add(prontuario);
            }

            prontuario.Status = StatusProntuario.AguardandoPaciente;
            await _context.SaveChangesAsync();

            var baseUrl = $"{Request.Scheme}://{Request.Host}";
            var linkCompleto = $"{baseUrl}/portal-paciente?token={tokenAcesso}&pid={pacienteId}";

            var linkDto = new LinkAcessoPacienteDto
            {
                PacienteId = pacienteId,
                TokenAcesso = tokenAcesso,
                ValidoAte = validoAte,
                LinkCompleto = linkCompleto
            };

            _logger.LogInformation($"Link de acesso gerado para paciente {paciente.Nome}");

            // Enviar notificação por email
            await _emailService.EnviarNotificacaoPreenchimentoAsync(
                paciente.Email, 
                paciente.Nome, 
                linkCompleto, 
                validoAte
            );

            return Ok(linkDto);
        }

        /// <summary>
        /// [RECEPCIONISTA] Listar prontuários pendentes de validação
        /// </summary>
        [HttpGet("pendentes-validacao")]
        [RequirePermissao("PodeEditarPaciente")]
        public async Task<ActionResult> GetProntuariosPendentesValidacao()
        {
            var prontuariosPendentes = await _context.Prontuarios
                .Include(p => p.Paciente)
                .Where(p => p.Status == StatusProntuario.PacientePreencheu)
                .OrderBy(p => p.DataPreenchimentoPaciente)
                .Select(p => new
                {
                    ProntuarioId = p.Id,
                    PacienteId = p.PacienteId,
                    NomePaciente = p.Paciente.Nome,
                    EmailPaciente = p.Paciente.Email,
                    TelefonePaciente = p.Paciente.Telefone,
                    DataPreenchimento = p.DataPreenchimentoPaciente,
                    QueixaPrincipal = p.QueixaPrincipal,
                    TemInformacoesEmergencia = !string.IsNullOrEmpty(p.ContatoEmergencia),
                    Status = p.Status
                })
                .ToListAsync();

            return Ok(new
            {
                Total = prontuariosPendentes.Count,
                Prontuarios = prontuariosPendentes
            });
        }

        /// <summary>
        /// [RECEPCIONISTA] Validar dados preenchidos pelo paciente
        /// </summary>
        [HttpPost("validar/{prontuarioId}")]
        [RequirePermissao("PodeEditarPaciente")]
        public async Task<ActionResult> ValidarDadosPaciente(int prontuarioId, [FromBody] string? observacoesRecepcionista)
        {
            var prontuario = await _context.Prontuarios
                .Include(p => p.Paciente)
                .FirstOrDefaultAsync(p => p.Id == prontuarioId);

            if (prontuario == null)
                return NotFound("Prontuário não encontrado");

            if (prontuario.Status != StatusProntuario.PacientePreencheu)
                return BadRequest("Prontuário não está pendente de validação");

            // Marcar como validado pela recepcionista
            prontuario.RecepcionistaValidouDados = true;
            prontuario.ObservacoesRecepcionista = observacoesRecepcionista;
            prontuario.Status = StatusProntuario.ValidadoRecepcionista;

            await _context.SaveChangesAsync();

            _logger.LogInformation($"Prontuário de {prontuario.Paciente.Nome} validado pela recepcionista");

            // Enviar notificação de validação
            await _emailService.EnviarNotificacaoValidacaoAsync(
                prontuario.Paciente.Email,
                prontuario.Paciente.Nome,
                DateTime.Now
            );

            return Ok(new
            {
                Mensagem = "Dados validados com sucesso",
                Status = "ValidadoRecepcionista",
                PacienteNome = prontuario.Paciente.Nome
            });
        }

        /// <summary>
        /// [RECEPCIONISTA] Solicitar correção de dados ao paciente
        /// </summary>
        [HttpPost("solicitar-correcao/{prontuarioId}")]
        [RequirePermissao("PodeEditarPaciente")]
        public async Task<ActionResult> SolicitarCorrecao(int prontuarioId, [FromBody] string motivoCorrecao)
        {
            var prontuario = await _context.Prontuarios
                .Include(p => p.Paciente)
                .FirstOrDefaultAsync(p => p.Id == prontuarioId);

            if (prontuario == null)
                return NotFound("Prontuário não encontrado");

            // Voltar status para aguardando paciente
            prontuario.Status = StatusProntuario.AguardandoPaciente;
            prontuario.ObservacoesRecepcionista = $"CORREÇÃO SOLICITADA: {motivoCorrecao}";

            await _context.SaveChangesAsync();

            _logger.LogInformation($"Correção solicitada para prontuário de {prontuario.Paciente.Nome}: {motivoCorrecao}");

            // Gerar novo link de acesso para correção
            var tokenAcesso = GerarTokenSeguro();
            var baseUrl = $"{Request.Scheme}://{Request.Host}";
            var linkCorrecao = $"{baseUrl}/portal-paciente?token={tokenAcesso}&pid={prontuario.PacienteId}";

            // Enviar notificação de correção
            await _emailService.EnviarNotificacaoCorrecaoAsync(
                prontuario.Paciente.Email,
                prontuario.Paciente.Nome,
                motivoCorrecao,
                linkCorrecao
            );
            return Ok(new
            {
                Mensagem = "Solicitação de correção enviada ao paciente",
                Status = "AguardandoPaciente",
                Motivo = motivoCorrecao
            });
        }

        /// <summary>
        /// [DOUTOR] Listar prontuários prontos para consulta
        /// </summary>
        [HttpGet("prontos-consulta")]
        [RequirePermissao("PodeVerProntuario")]
        public async Task<ActionResult> GetProntuariosProntosConsulta()
        {
            var prontosConsulta = await _context.Prontuarios
                .Include(p => p.Paciente)
                .Where(p => p.Status == StatusProntuario.ProntoConsulta)
                .OrderBy(p => p.DataPreenchimentoPaciente)
                .Select(p => new
                {
                    ProntuarioId = p.Id,
                    PacienteId = p.PacienteId,
                    NomePaciente = p.Paciente.Nome,
                    QueixaPrincipal = p.QueixaPrincipal,
                    SintomasAtuais = p.SintomasAtuais,
                    ExpectativasConsulta = p.ExpectativasConsulta,
                    EscalaDor = p.EscalaDor,
                    MedicamentosAtuais = p.MedicamentosAtuaisPaciente,
                    DataPreenchimento = p.DataPreenchimentoPaciente,
                    ObservacoesRecepcionista = p.ObservacoesRecepcionista,
                    Status = p.Status
                })
                .ToListAsync();

            return Ok(new
            {
                Total = prontosConsulta.Count,
                Prontuarios = prontosConsulta
            });
        }

        /// <summary>
        /// [DOUTOR] Marcar prontuário como revisado pelo médico
        /// </summary>
        [HttpPost("revisar/{prontuarioId}")]
        [RequirePermissao("PodeEditarProntuario")]
        public async Task<ActionResult> RevisarProntuario(int prontuarioId, [FromBody] string? observacoesMedico)
        {
            var prontuario = await _context.Prontuarios
                .Include(p => p.Paciente)
                .FirstOrDefaultAsync(p => p.Id == prontuarioId);

            if (prontuario == null)
                return NotFound("Prontuário não encontrado");

            // Marcar como revisado pelo médico
            prontuario.MedicoRevisouProntuario = true;
            if (!string.IsNullOrEmpty(observacoesMedico))
            {
                // Adicionar observações do médico aos objetivos da terapia
                prontuario.ObjetivosTherapia = string.IsNullOrEmpty(prontuario.ObjetivosTherapia) 
                    ? observacoesMedico 
                    : $"{prontuario.ObjetivosTherapia}\n\nObservações médicas: {observacoesMedico}";
            }

            await _context.SaveChangesAsync();

            _logger.LogInformation($"Prontuário de {prontuario.Paciente.Nome} revisado pelo médico");

            return Ok(new
            {
                Mensagem = "Prontuário revisado com sucesso",
                PacienteNome = prontuario.Paciente.Nome,
                Status = "RevisadoMedico"
            });
        }

        /// <summary>
        /// [GERAL] Obter estatísticas do preenchimento colaborativo
        /// </summary>
        [HttpGet("estatisticas")]
        [RequirePermissao("PodeVerDashboard")]
        public async Task<ActionResult> GetEstatisticasPreenchimento()
        {
            var estatisticas = new
            {
                AguardandoPaciente = await _context.Prontuarios.CountAsync(p => p.Status == StatusProntuario.AguardandoPaciente),
                PacientePreencheu = await _context.Prontuarios.CountAsync(p => p.Status == StatusProntuario.PacientePreencheu),
                ValidadoRecepcionista = await _context.Prontuarios.CountAsync(p => p.Status == StatusProntuario.ValidadoRecepcionista),
                ProntoConsulta = await _context.Prontuarios.CountAsync(p => p.Status == StatusProntuario.ProntoConsulta),
                Finalizados = await _context.Prontuarios.CountAsync(p => p.Status == StatusProntuario.Finalizado),
                
                TotalProntuarios = await _context.Prontuarios.CountAsync(),
                TaxaPreenchimentoPaciente = await CalcularTaxaPreenchimento(),
                TempoMedioPreenchimento = await CalcularTempoMedioPreenchimento()
            };

            return Ok(estatisticas);
        }

        #region Métodos Auxiliares

        private string GerarTokenSeguro()
        {
            using var rng = RandomNumberGenerator.Create();
            var bytes = new byte[32];
            rng.GetBytes(bytes);
            return Convert.ToBase64String(bytes).Replace("+", "-").Replace("/", "_").Replace("=", "");
        }

        private async Task<double> CalcularTaxaPreenchimento()
        {
            var total = await _context.Prontuarios.CountAsync();
            if (total == 0) return 0;

            var preenchidos = await _context.Prontuarios.CountAsync(p => p.PacientePreencheuAnamnese);
            return Math.Round((double)preenchidos / total * 100, 2);
        }

        private async Task<double> CalcularTempoMedioPreenchimento()
        {
            var prontuariosComTempo = await _context.Prontuarios
                .Where(p => p.DataCriacao != default && p.DataPreenchimentoPaciente.HasValue)
                .Select(p => new { 
                    Inicio = p.DataCriacao, 
                    Fim = p.DataPreenchimentoPaciente.Value 
                })
                .ToListAsync();

            if (!prontuariosComTempo.Any()) return 0;

            var tempoMedio = prontuariosComTempo
                .Average(p => (p.Fim - p.Inicio).TotalHours);

            return Math.Round(tempoMedio, 2);
        }

        #endregion

        #region Endpoints para Médicos

        /// <summary>
        /// [MÉDICO] Obter estatísticas para dashboard médico
        /// </summary>
        [HttpGet("estatisticas-medico")]
        [RequirePermissao("PodeVerProntuario")]
        public async Task<ActionResult<object>> GetEstatisticasMedico()
        {
            var hoje = DateTime.Today;
            var inicioMes = new DateTime(hoje.Year, hoje.Month, 1);

            var prontuariosProntos = await _context.Prontuarios
                .Where(p => p.Status == StatusProntuario.ValidadoRecepcionista)
                .CountAsync();

            var pacientesHoje = await _context.Agendamentos
                .Where(a => a.DataHora.Date == hoje && a.Status == StatusAgendamento.Agendado)
                .CountAsync();

            var sessoesHoje = await _context.SessoesTerapia
                .Where(s => s.DataSessao.Date == hoje)
                .CountAsync();

            var sessoesMes = await _context.SessoesTerapia
                .Where(s => s.DataSessao >= inicioMes)
                .ToListAsync();

            var tempoMedioSessao = sessoesMes.Any() ? 50 : 0; // Assume 50min por sessão

            var pacientesAtivos = await _context.Prontuarios
                .Where(p => p.Status != StatusProntuario.Finalizado)
                .CountAsync();

            var totalAgendamentos = await _context.Agendamentos
                .Where(a => a.DataHora >= inicioMes)
                .CountAsync();

            var comparecimentos = await _context.Agendamentos
                .Where(a => a.DataHora >= inicioMes && a.Status == StatusAgendamento.Realizado)
                .CountAsync();

            var taxaComparecimento = totalAgendamentos > 0 
                ? Math.Round((double)comparecimentos / totalAgendamentos * 100, 1) 
                : 0;

            return Ok(new
            {
                prontuariosProntos,
                pacientesHoje,
                sessoesHoje,
                tempoMedioSessao,
                pacientesAtivos,
                sessoesMesAtual = sessoesMes.Count,
                taxaComparecimento
            });
        }

        /// <summary>
        /// [MÉDICO] Obter prontuários prontos para consulta
        /// </summary>
        [HttpGet("medico/prontos-consulta")]
        [RequirePermissao("PodeVerProntuario")]
        public async Task<ActionResult<object>> GetProntuariosProntosMedico()
        {
            var prontuarios = await _context.Prontuarios
                .Include(p => p.Paciente)
                .Where(p => p.Status == StatusProntuario.ValidadoRecepcionista)
                .Select(p => new
                {
                    prontuarioId = p.Id,
                    nomePaciente = p.Paciente.Nome,
                    emailPaciente = p.Paciente.Email,
                    telefonePaciente = p.Paciente.Telefone,
                    dataValidacao = p.DataPreenchimentoPaciente,
                    queixaPrincipal = p.QueixaPrincipal,
                    proximaConsulta = _context.Agendamentos
                        .Where(a => a.PacienteId == p.PacienteId && 
                                   a.DataHora > DateTime.Now && 
                                   a.Status == StatusAgendamento.Agendado)
                        .OrderBy(a => a.DataHora)
                        .Select(a => a.DataHora)
                        .FirstOrDefault(),
                    prioridade = p.EscalaDor >= 8 || 
                                (p.SintomasAtuais != null && 
                                 (p.SintomasAtuais.Contains("urgente") || 
                                  p.SintomasAtuais.Contains("emergência") ||
                                  p.SintomasAtuais.Contains("crise")))
                })
                .OrderByDescending(p => p.prioridade)
                .ThenBy(p => p.dataValidacao)
                .ToListAsync();

            return Ok(new { prontuarios });
        }

        /// <summary>
        /// [MÉDICO] Marcar prontuário como revisado pelo médico
        /// </summary>
        [HttpPost("marcar-revisado/{prontuarioId}")]
        [RequirePermissao("PodeEditarProntuario")]
        public async Task<ActionResult<object>> MarcarComoRevisado(int prontuarioId)
        {
            var prontuario = await _context.Prontuarios
                .Include(p => p.Paciente)
                .FirstOrDefaultAsync(p => p.Id == prontuarioId);

            if (prontuario == null)
                return NotFound("Prontuário não encontrado");

            prontuario.Status = StatusProntuario.ProntoConsulta;
            prontuario.MedicoRevisouProntuario = true;

            await _context.SaveChangesAsync();

            _logger.LogInformation($"Prontuário {prontuarioId} marcado como revisado pelo médico para paciente {prontuario.Paciente.Nome}");

            return Ok(new 
            { 
                message = "Prontuário marcado como revisado",
                pacienteNome = prontuario.Paciente.Nome,
                status = prontuario.Status.ToString()
            });
        }

        /// <summary>
        /// [MÉDICO] Obter prontuários finalizados/arquivados
        /// </summary>
        [HttpGet("prontuarios-finalizados")]
        [RequirePermissao("PodeVerProntuario")]
        public async Task<ActionResult<object>> GetProntuariosFinalizados([FromQuery] int pagina = 1, [FromQuery] int itensPorPagina = 20)
        {
            var skip = (pagina - 1) * itensPorPagina;

            var query = _context.Prontuarios
                .Include(p => p.Paciente)
                .Include(p => p.Sessoes)
                .Where(p => p.Status == StatusProntuario.Finalizado).OrderByDescending(p => p.DataCriacao);

            var total = await query.CountAsync();

            var prontuarios = await query
                .Skip(skip)
                .Take(itensPorPagina)
                .Select(p => new
                {
                    prontuarioId = p.Id,
                    nomePaciente = p.Paciente.Nome,
                    emailPaciente = p.Paciente.Email,
                    dataInicio = p.DataCriacao,
                    totalSessoes = p.Sessoes.Count,
                    queixaPrincipal = p.QueixaPrincipal,
                })
                .ToListAsync();

            return Ok(new 
            { 
                prontuarios,
                paginacao = new
                {
                    paginaAtual = pagina,
                    itensPorPagina,
                    totalItens = total,
                    totalPaginas = (int)Math.Ceiling((double)total / itensPorPagina)
                }
            });
        }

        #endregion
    }
}