using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using ConsultorioPsicologico.Data;
using ConsultorioPsicologico.Models;
using ConsultorioPsicologico.DTOs;
using ConsultorioPsicologico.Middleware;
using ConsultorioPsicologico.Services;

namespace ConsultorioPsicologico.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class AgendamentoController : ControllerBase
    {
        private readonly ConsultorioContext _context;
        private readonly IEmailService _emailService;
        
        public AgendamentoController(ConsultorioContext context, IEmailService emailService)
        {
            _context = context;
            _emailService = emailService;
        }
        
        [HttpGet]
        [RequirePermissao("PodeVerAgenda")]
        public async Task<ActionResult<IEnumerable<Agendamento>>> GetAgendamentos([FromQuery] DateTime? dataInicio = null, [FromQuery] DateTime? dataFim = null)
        {
            var query = _context.Agendamentos
                .Include(a => a.Paciente)
                .AsQueryable();
                
            // Temporariamente removido filtro de autenticação para compatibilidade com frontend
                
            if (dataInicio.HasValue)
                query = query.Where(a => a.DataHora >= dataInicio.Value);
                
            if (dataFim.HasValue)
                query = query.Where(a => a.DataHora <= dataFim.Value);
                
            return await query.OrderBy(a => a.DataHora).ToListAsync();
        }
        
        [HttpGet("{id}")]
        [RequirePermissao("PodeVerAgenda")]
        public async Task<ActionResult<Agendamento>> GetAgendamento(int id)
        {
            var agendamento = await _context.Agendamentos
                .Include(a => a.Paciente)
                .FirstOrDefaultAsync(a => a.Id == id);
                
            if (agendamento == null)
                return NotFound();
                
            return agendamento;
        }
        
        [HttpPost]
        public async Task<ActionResult<Agendamento>> PostAgendamento(CriarAgendamentoDto dto)
        {
            // Temporariamente removidas validações de autenticação para compatibilidade
            
            var agendamento = new Agendamento
            {
                PacienteId = dto.PacienteId,
                DataHora = dto.DataHora,
                DuracaoMinutos = dto.DuracaoMinutos,
                Observacoes = dto.Observacoes,
                SessaoRecorrente = dto.SessaoRecorrente,
                TipoRecorrencia = dto.TipoRecorrencia,
                DataFimRecorrencia = dto.DataFimRecorrencia
            };
            
            // Verificar conflitos de horário
            if (await VerificarConflito(agendamento.DataHora, agendamento.DuracaoMinutos))
            {
                return BadRequest("Horário já ocupado ou em conflito com outro agendamento");
            }
            
            _context.Agendamentos.Add(agendamento);
            await _context.SaveChangesAsync();
            
            // Criar agendamentos recorrentes se necessário
            if (agendamento.SessaoRecorrente && agendamento.TipoRecorrencia.HasValue)
            {
                await CriarAgendamentosRecorrentes(agendamento);
            }

            // Enviar confirmação por email
            var paciente = await _context.Pacientes.FindAsync(agendamento.PacienteId);
            if (paciente != null)
            {
                await _emailService.EnviarConfirmacaoAgendamentoAsync(
                    paciente.Email,
                    paciente.Nome,
                    agendamento.DataHora
                );
            }
            
            return CreatedAtAction(nameof(GetAgendamento), new { id = agendamento.Id }, agendamento);
        }
        
        [HttpPut("{id}/remarcar")]
        public async Task<IActionResult> RemarcarAgendamento(int id, RemarcarAgendamentoDto dto)
        {
            var agendamento = await _context.Agendamentos.FindAsync(id);
            
            if (agendamento == null)
                return NotFound();
                
            // Verificar conflitos no novo horário
            if (await VerificarConflito(dto.NovaDataHora, agendamento.DuracaoMinutos, id))
            {
                return BadRequest("Novo horário já ocupado ou em conflito com outro agendamento");
            }
            
            agendamento.DataHora = dto.NovaDataHora;
            agendamento.Status = StatusAgendamento.Remarcado;
            agendamento.NumeroTentativasRemarcacao++;
            agendamento.DataUltimaRemarcacao = DateTime.Now;
            agendamento.MotivoRemarcacao = dto.Motivo;
            agendamento.DataAlteracao = DateTime.Now;
            
            await _context.SaveChangesAsync();
            
            return NoContent();
        }
        
        [HttpPut("{id}/status")]
        public async Task<IActionResult> AlterarStatus(int id, AlterarStatusDto dto)
        {
            var agendamento = await _context.Agendamentos.FindAsync(id);
            
            if (agendamento == null)
                return NotFound();
                
            agendamento.Status = dto.Status;
            agendamento.DataAlteracao = DateTime.Now;
            
            if (!string.IsNullOrEmpty(dto.Observacoes))
                agendamento.Observacoes = dto.Observacoes;
            
            await _context.SaveChangesAsync();
            
            return NoContent();
        }
        
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteAgendamento(int id)
        {
            var agendamento = await _context.Agendamentos.FindAsync(id);
            
            if (agendamento == null)
                return NotFound();
                
            _context.Agendamentos.Remove(agendamento);
            await _context.SaveChangesAsync();
            
            return NoContent();
        }
        
        [HttpGet("horarios-disponiveis")]
        public async Task<ActionResult<IEnumerable<DateTime>>> GetHorariosDisponiveis(
            [FromQuery] DateTime data, 
            [FromQuery] int duracaoMinutos = 50)
        {
            var horariosOcupados = await _context.Agendamentos
                .Where(a => a.DataHora.Date == data.Date && 
                           a.Status != StatusAgendamento.Cancelado)
                .Select(a => new { a.DataHora, a.DuracaoMinutos })
                .ToListAsync();
                
            var horariosDisponiveis = new List<DateTime>();
            var horarioInicio = data.Date.AddHours(8); // 08:00
            var horarioFim = data.Date.AddHours(18); // 18:00
            
            for (var horario = horarioInicio; horario < horarioFim; horario = horario.AddMinutes(60))
            {
                var conflito = horariosOcupados.Any(h => 
                    (horario >= h.DataHora && horario < h.DataHora.AddMinutes(h.DuracaoMinutos)) ||
                    (horario.AddMinutes(duracaoMinutos) > h.DataHora && horario < h.DataHora.AddMinutes(h.DuracaoMinutos)));
                    
                if (!conflito)
                    horariosDisponiveis.Add(horario);
            }
            
            return horariosDisponiveis;
        }
        
        private async Task<bool> VerificarConflito(DateTime dataHora, int duracaoMinutos, int? agendamentoIdExcluir = null)
        {
            var query = _context.Agendamentos
                .Where(a => a.Status != StatusAgendamento.Cancelado &&
                           a.DataHora.Date == dataHora.Date);
                           
            if (agendamentoIdExcluir.HasValue)
                query = query.Where(a => a.Id != agendamentoIdExcluir.Value);
                
            var agendamentosExistentes = await query
                .Select(a => new { a.DataHora, a.DuracaoMinutos })
                .ToListAsync();
                
            return agendamentosExistentes.Any(a =>
                (dataHora >= a.DataHora && dataHora < a.DataHora.AddMinutes(a.DuracaoMinutos)) ||
                (dataHora.AddMinutes(duracaoMinutos) > a.DataHora && dataHora < a.DataHora.AddMinutes(a.DuracaoMinutos)));
        }
        
        private async Task CriarAgendamentosRecorrentes(Agendamento agendamentoPai)
        {
            if (!agendamentoPai.TipoRecorrencia.HasValue || !agendamentoPai.DataFimRecorrencia.HasValue)
                return;
                
            var dataProximo = agendamentoPai.DataHora;
            var incremento = agendamentoPai.TipoRecorrencia.Value switch
            {
                TipoRecorrencia.Semanal => TimeSpan.FromDays(7),
                TipoRecorrencia.Quinzenal => TimeSpan.FromDays(14),
                TipoRecorrencia.Mensal => TimeSpan.FromDays(30),
                _ => TimeSpan.FromDays(7)
            };
            
            var agendamentosRecorrentes = new List<Agendamento>();
            
            while (dataProximo.Add(incremento) <= agendamentoPai.DataFimRecorrencia.Value)
            {
                dataProximo = dataProximo.Add(incremento);
                
                // Verificar se não há conflito
                if (!await VerificarConflito(dataProximo, agendamentoPai.DuracaoMinutos))
                {
                    agendamentosRecorrentes.Add(new Agendamento
                    {
                        PacienteId = agendamentoPai.PacienteId,
                        DataHora = dataProximo,
                        DuracaoMinutos = agendamentoPai.DuracaoMinutos,
                        Observacoes = agendamentoPai.Observacoes,
                        SessaoRecorrente = false, // Não são recorrentes, são filhos
                        AgendamentoPaiId = agendamentoPai.Id
                    });
                }
            }
            
            if (agendamentosRecorrentes.Any())
            {
                _context.Agendamentos.AddRange(agendamentosRecorrentes);
                await _context.SaveChangesAsync();
            }
        }
        
        // Endpoints para Check-in
        [HttpGet("checkin/buscar")]
        [AllowAnonymous]
        public async Task<ActionResult<IEnumerable<object>>> BuscarAgendamentosParaCheckin(
            [FromQuery] string? cpf = null,
            [FromQuery] string? telefone = null,
            [FromQuery] DateTime? dataHoje = null)
        {
            if (string.IsNullOrEmpty(cpf) && string.IsNullOrEmpty(telefone))
                return BadRequest("Informe CPF ou telefone para buscar agendamentos.");

            var data = dataHoje ?? DateTime.Today;

            var query = _context.Agendamentos
                .Include(a => a.Paciente)
                .Where(a => a.DataHora.Date == data.Date &&
                           a.Status != StatusAgendamento.Cancelado &&
                           a.Status != StatusAgendamento.Realizado);

            if (!string.IsNullOrEmpty(cpf))
            {
                query = query.Where(a => a.Paciente.CPF == cpf);
            }
            else if (!string.IsNullOrEmpty(telefone))
            {
                var telefoneClean = telefone.Replace("(", "").Replace(")", "").Replace(" ", "").Replace("-", "");
                query = query.Where(a => a.Paciente.Telefone.Replace("(", "").Replace(")", "").Replace(" ", "").Replace("-", "").Contains(telefoneClean));
            }

            var agendamentos = await query
                .OrderBy(a => a.DataHora)
                .Select(a => new
                {
                    a.Id,
                    a.DataHora,
                    a.DuracaoMinutos,
                    a.Status,
                    a.Observacoes,
                    Paciente = new
                    {
                        a.Paciente.Id,
                        a.Paciente.Nome,
                        a.Paciente.Email,
                        a.Paciente.Telefone
                    },
                    Psicologo = new
                    {
                        Nome = "Dr. Clayton" // Temporário até implementar relacionamento
                    }
                })
                .ToListAsync();

            return agendamentos;
        }

        [HttpPost("{id}/checkin")]
        [AllowAnonymous]
        public async Task<ActionResult<object>> RealizarCheckin(int id, CheckinDto dto)
        {
            var agendamento = await _context.Agendamentos
                .Include(a => a.Paciente)
                .FirstOrDefaultAsync(a => a.Id == id);

            if (agendamento == null)
                return NotFound("Agendamento não encontrado.");

            if (agendamento.DataHora.Date != DateTime.Today)
                return BadRequest("Check-in só pode ser realizado no dia da consulta.");

            if (agendamento.Status == StatusAgendamento.Cancelado)
                return BadRequest("Agendamento cancelado.");

            if (agendamento.Status == StatusAgendamento.Realizado)
                return BadRequest("Consulta já realizada.");

            // Atualizar status para "Confirmado" (paciente chegou)
            agendamento.Status = StatusAgendamento.Confirmado;
            agendamento.DataAlteracao = DateTime.Now;
            
            // Adicionar observação sobre horário de chegada
            var horarioChegada = dto.HorarioChegada ?? DateTime.Now;
            agendamento.Observacoes += $" | Check-in: {horarioChegada:HH:mm}";

            await _context.SaveChangesAsync();

            // Notificar recepção (aqui poderia enviar um email ou notificação)
            await _emailService.EnviarNotificacaoCheckinAsync(
                "recepcionista@clinica.com",
                agendamento.Paciente.Nome,
                horarioChegada
            );

            return Ok(new
            {
                message = "Check-in realizado com sucesso!",
                agendamento = new
                {
                    agendamento.Id,
                    agendamento.DataHora,
                    agendamento.Status,
                    Paciente = agendamento.Paciente.Nome,
                    HorarioCheckin = horarioChegada
                }
            });
        }

        [HttpGet("fila/posicao/{agendamentoId}")]
        [AllowAnonymous]
        public async Task<ActionResult<object>> ObterPosicaoFila(int agendamentoId)
        {
            var agendamento = await _context.Agendamentos
                .Include(a => a.Paciente)
                .FirstOrDefaultAsync(a => a.Id == agendamentoId);

            if (agendamento == null)
                return NotFound();

            // Buscar todos os agendamentos confirmados de hoje, ordenados por horário
            var filaHoje = await _context.Agendamentos
                .Where(a => a.DataHora.Date == DateTime.Today &&
                           a.Status == StatusAgendamento.Confirmado &&
                           a.DataHora <= agendamento.DataHora)
                .OrderBy(a => a.DataHora)
                .ToListAsync();

            var posicao = filaHoje.FindIndex(a => a.Id == agendamentoId) + 1;

            return Ok(new
            {
                posicao = posicao > 0 ? posicao : 1,
                totalFila = filaHoje.Count,
                estimativaAtendimento = agendamento.DataHora.AddMinutes((posicao - 1) * 60) // Estimativa de 1h por consulta
            });
        }

        [HttpGet("fila/atual")]
        [RequirePermissao("PodeVerAgenda")]
        public async Task<ActionResult<IEnumerable<object>>> ObterFilaAtual()
        {
            var fila = await _context.Agendamentos
                .Include(a => a.Paciente)
                .Where(a => a.DataHora.Date == DateTime.Today &&
                           a.Status == StatusAgendamento.Confirmado)
                .OrderBy(a => a.DataHora)
                .Select(a => new
                {
                    a.Id,
                    a.DataHora,
                    a.Status,
                    Paciente = a.Paciente.Nome,
                    HorarioCheckin = a.Observacoes != null && a.Observacoes.Contains("Check-in:") 
                        ? a.Observacoes.Substring(a.Observacoes.LastIndexOf("Check-in:") + 9).Trim()
                        : null,
                    TempoEspera = DateTime.Now - a.DataHora
                })
                .ToListAsync();

            return Ok(fila);
        }
    }
}