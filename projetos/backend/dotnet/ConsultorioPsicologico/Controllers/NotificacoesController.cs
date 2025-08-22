using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ConsultorioPsicologico.Data;
using ConsultorioPsicologico.Models;
using System.Text.Json;

namespace ConsultorioPsicologico.Controllers
{
    [ApiController]
    [Route("api/notificacoes")]
    public class NotificacoesController : ControllerBase
    {
        private readonly ConsultorioContext _context;
        private readonly ILogger<NotificacoesController> _logger;
        private static readonly List<StatusUpdate> _statusUpdatesCache = new();
        private static readonly List<LembreteDto> _lembretesCache = new();

        public NotificacoesController(ConsultorioContext context, ILogger<NotificacoesController> logger)
        {
            _context = context;
            _logger = logger;
        }

        /// <summary>
        /// Obter atualizações de status pendentes
        /// </summary>
        [HttpGet("status-updates")]
        public ActionResult<List<StatusUpdate>> GetStatusUpdates()
        {
            try
            {
                // Em produção, isso seria baseado no usuário/sessão
                var updates = _statusUpdatesCache.ToList();
                _statusUpdatesCache.Clear(); // Limpar após retorno
                
                return Ok(updates);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro ao obter status updates");
                return StatusCode(500, "Erro interno do servidor");
            }
        }

        /// <summary>
        /// Adicionar status update (usado internamente pelo sistema)
        /// </summary>
        [HttpPost("status-updates")]
        public ActionResult AdicionarStatusUpdate([FromBody] StatusUpdate update)
        {
            try
            {
                update.Timestamp = DateTime.Now;
                _statusUpdatesCache.Add(update);
                
                _logger.LogInformation($"Status update adicionado: {update.Tipo} - {update.Mensagem}");
                
                return Ok();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro ao adicionar status update");
                return StatusCode(500, "Erro interno do servidor");
            }
        }

        /// <summary>
        /// Obter lembretes pendentes
        /// </summary>
        [HttpGet("lembretes")]
        public async Task<ActionResult<List<LembreteDto>>> GetLembretes()
        {
            try
            {
                var agora = DateTime.Now;
                var lembretes = new List<LembreteDto>();

                // Verificar consultas que precisam de lembrete
                var consultasProximas = await _context.Agendamentos
                    .Include(a => a.Paciente)
                    .Include(a => a.Psicologo)
                    .Where(a => a.DataHora > agora && 
                               a.DataHora <= agora.AddMinutes(30) && 
                               a.Status == StatusAgendamento.Agendado)
                    .ToListAsync();

                foreach (var consulta in consultasProximas)
                {
                    var minutosRestantes = (int)(consulta.DataHora - agora).TotalMinutes;
                    
                    lembretes.Add(new LembreteDto
                    {
                        Id = $"consulta_{consulta.Id}",
                        Tipo = "consulta_proxima",
                        Mensagem = $"Consulta com {consulta.Paciente.Nome} em {minutosRestantes} minutos ({consulta.DataHora:HH:mm})",
                        Urgente = minutosRestantes <= 10,
                        DataHora = consulta.DataHora,
                        Acoes = new List<AcaoLembrete>
                        {
                            new() { Texto = "Ver Prontuário", Callback = $"verProntuario({consulta.PacienteId})" },
                            new() { Texto = "Ir para Calendário", Callback = "abrirCalendario()" }
                        }
                    });
                }

                // Verificar prontuários que precisam de atenção
                var prontuariosPendentes = await _context.Prontuarios
                    .Include(p => p.Paciente)
                    .Where(p => p.Status == StatusProntuario.PacientePreencheu && 
                               p.DataPreenchimentoPaciente.HasValue &&
                               p.DataPreenchimentoPaciente.Value < agora.AddHours(-2))
                    .Take(5)
                    .ToListAsync();

                foreach (var prontuario in prontuariosPendentes)
                {
                    var horasEspera = (int)(agora - prontuario.DataPreenchimentoPaciente.Value).TotalHours;
                    
                    lembretes.Add(new LembreteDto
                    {
                        Id = $"prontuario_{prontuario.Id}",
                        Tipo = "prontuario_pendente",
                        Mensagem = $"Prontuário de {prontuario.Paciente.Nome} aguarda validação há {horasEspera}h",
                        Urgente = horasEspera > 4,
                        DataHora = prontuario.DataPreenchimentoPaciente.Value,
                        Acoes = new List<AcaoLembrete>
                        {
                            new() { Texto = "Validar Agora", Callback = $"validarProntuario({prontuario.Id})" }
                        }
                    });
                }

                // Adicionar lembretes personalizados do cache
                lembretes.AddRange(_lembretesCache.Where(l => !l.Visto));

                return Ok(lembretes);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro ao obter lembretes");
                return StatusCode(500, "Erro interno do servidor");
            }
        }

        /// <summary>
        /// Marcar lembrete como visto
        /// </summary>
        [HttpPost("lembretes/{id}/visto")]
        public ActionResult MarcarLembreteVisto(string id)
        {
            try
            {
                var lembrete = _lembretesCache.FirstOrDefault(l => l.Id == id);
                if (lembrete != null)
                {
                    lembrete.Visto = true;
                    lembrete.DataVisto = DateTime.Now;
                }

                return Ok();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro ao marcar lembrete como visto");
                return StatusCode(500, "Erro interno do servidor");
            }
        }

        /// <summary>
        /// Criar lembrete personalizado
        /// </summary>
        [HttpPost("lembretes")]
        public ActionResult CriarLembrete([FromBody] CriarLembreteDto dto)
        {
            try
            {
                var lembrete = new LembreteDto
                {
                    Id = Guid.NewGuid().ToString(),
                    Tipo = dto.Tipo,
                    Mensagem = dto.Mensagem,
                    Urgente = dto.Urgente,
                    DataHora = dto.DataHora ?? DateTime.Now,
                    Acoes = dto.Acoes ?? new List<AcaoLembrete>()
                };

                _lembretesCache.Add(lembrete);

                _logger.LogInformation($"Lembrete criado: {lembrete.Mensagem}");

                return Ok(new { lembreteId = lembrete.Id });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro ao criar lembrete");
                return StatusCode(500, "Erro interno do servidor");
            }
        }

        /// <summary>
        /// Obter configurações de notificação do usuário
        /// </summary>
        [HttpGet("configuracoes")]
        public ActionResult<ConfiguracaoNotificacao> GetConfiguracoes()
        {
            try
            {
                // Em produção, buscar do banco de dados por usuário
                var configuracoes = new ConfiguracaoNotificacao
                {
                    HabilitarDesktop = true,
                    HabilitarSom = true,
                    HabilitarLembretes = true,
                    IntervaloVerificacao = 30000,
                    TiposHabilitados = new List<string> { "all" }
                };

                return Ok(configuracoes);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro ao obter configurações");
                return StatusCode(500, "Erro interno do servidor");
            }
        }

        /// <summary>
        /// Atualizar configurações de notificação
        /// </summary>
        [HttpPut("configuracoes")]
        public ActionResult AtualizarConfiguracoes([FromBody] ConfiguracaoNotificacao config)
        {
            try
            {
                // Em produção, salvar no banco de dados
                _logger.LogInformation("Configurações de notificação atualizadas");
                
                return Ok(new { mensagem = "Configurações atualizadas com sucesso" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro ao atualizar configurações");
                return StatusCode(500, "Erro interno do servidor");
            }
        }

        /// <summary>
        /// Método helper para notificar eventos do sistema
        /// </summary>
        public static void NotificarEvento(string tipo, string titulo, string mensagem, object? dadosAdicionais = null)
        {
            var update = new StatusUpdate
            {
                Tipo = tipo,
                Titulo = titulo,
                Mensagem = mensagem,
                DadosAdicionais = dadosAdicionais != null ? JsonSerializer.Serialize(dadosAdicionais) : null,
                Timestamp = DateTime.Now
            };

            _statusUpdatesCache.Add(update);
        }
    }

    // DTOs para notificações
    public class StatusUpdate
    {
        public string Tipo { get; set; } = string.Empty;
        public string Titulo { get; set; } = string.Empty;
        public string Mensagem { get; set; } = string.Empty;
        public string? DadosAdicionais { get; set; }
        public DateTime Timestamp { get; set; }
    }

    public class LembreteDto
    {
        public string Id { get; set; } = string.Empty;
        public string Tipo { get; set; } = string.Empty;
        public string Mensagem { get; set; } = string.Empty;
        public bool Urgente { get; set; }
        public DateTime DataHora { get; set; }
        public bool Visto { get; set; }
        public DateTime? DataVisto { get; set; }
        public List<AcaoLembrete> Acoes { get; set; } = new();
    }

    public class AcaoLembrete
    {
        public string Texto { get; set; } = string.Empty;
        public string Callback { get; set; } = string.Empty;
        public string Estilo { get; set; } = string.Empty;
        public bool FecharAposAcao { get; set; } = true;
    }

    public class CriarLembreteDto
    {
        public string Tipo { get; set; } = string.Empty;
        public string Mensagem { get; set; } = string.Empty;
        public bool Urgente { get; set; }
        public DateTime? DataHora { get; set; }
        public List<AcaoLembrete>? Acoes { get; set; }
    }

    public class ConfiguracaoNotificacao
    {
        public bool HabilitarDesktop { get; set; }
        public bool HabilitarSom { get; set; }
        public bool HabilitarLembretes { get; set; }
        public int IntervaloVerificacao { get; set; }
        public List<string> TiposHabilitados { get; set; } = new();
    }
}