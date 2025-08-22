using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ConsultorioPsicologico.Data;
using ConsultorioPsicologico.Models;
using ConsultorioPsicologico.DTOs;

namespace ConsultorioPsicologico.Controllers
{
    [ApiController]
    [Route("api/calendario")]
    public class CalendarioController : ControllerBase
    {
        private readonly ConsultorioContext _context;
        private readonly ILogger<CalendarioController> _logger;

        public CalendarioController(ConsultorioContext context, ILogger<CalendarioController> logger)
        {
            _context = context;
            _logger = logger;
        }

        /// <summary>
        /// Obter agendamentos para o calendário
        /// </summary>
        [HttpGet("agendamentos")]
        public async Task<ActionResult> GetAgendamentos([FromQuery] DateTime? inicio, [FromQuery] DateTime? fim)
        {
            try
            {
                // Se não especificado, buscar do início do mês até o final do próximo mês
                var dataInicio = inicio ?? new DateTime(DateTime.Now.Year, DateTime.Now.Month, 1);
                var dataFim = fim ?? dataInicio.AddMonths(2).AddDays(-1);

                var agendamentos = await _context.Agendamentos
                    .Include(a => a.Paciente)
                    .Include(a => a.Psicologo)
                    .Where(a => a.DataHora >= dataInicio && a.DataHora <= dataFim)
                    .Select(a => new
                    {
                        id = a.Id,
                        pacienteId = a.PacienteId,
                        pacienteNome = a.Paciente.Nome,
                        medicoId = a.PsicologoId,
                        medicoNome = a.Psicologo.Nome,
                        dataHora = a.DataHora,
                        duracao = a.DuracaoMinutos,
                        status = (int)a.Status,
                        statusNome = a.Status.ToString(),
                        observacoes = a.Observacoes,
                        tipo = a.TipoConsulta
                    })
                    .OrderBy(a => a.dataHora)
                    .ToListAsync();

                return Ok(agendamentos);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro ao buscar agendamentos para calendário");
                return StatusCode(500, "Erro interno do servidor");
            }
        }

        /// <summary>
        /// Obter médicos para o filtro do calendário
        /// </summary>
        [HttpGet("medicos")]
        public async Task<ActionResult> GetMedicos()
        {
            try
            {
                var medicos = await _context.Psicologos
                    .Where(p => p.Ativo)
                    .Select(p => new
                    {
                        id = p.Id,
                        nome = p.Nome,
                        especialidade = p.Especializacoes
                    })
                    .OrderBy(p => p.nome)
                    .ToListAsync();

                return Ok(medicos);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro ao buscar médicos");
                return StatusCode(500, "Erro interno do servidor");
            }
        }

        /// <summary>
        /// Obter pacientes para o calendário
        /// </summary>
        [HttpGet("pacientes")]
        public async Task<ActionResult> GetPacientes()
        {
            try
            {
                var pacientes = await _context.Pacientes
                    .Where(p => p.Ativo)
                    .Select(p => new
                    {
                        id = p.Id,
                        nome = p.Nome,
                        telefone = p.Telefone,
                        email = p.Email
                    })
                    .OrderBy(p => p.nome)
                    .ToListAsync();

                return Ok(pacientes);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro ao buscar pacientes");
                return StatusCode(500, "Erro interno do servidor");
            }
        }

        /// <summary>
        /// Criar novo agendamento
        /// </summary>
        [HttpPost("agendamentos")]
        public async Task<ActionResult> CriarAgendamento([FromBody] CriarAgendamentoCalendarioDto dto)
        {
            try
            {
                // Verificar se médico e paciente existem
                var medico = await _context.Psicologos.FindAsync(dto.MedicoId);
                var paciente = await _context.Pacientes.FindAsync(dto.PacienteId);

                if (medico == null)
                    return BadRequest("Médico não encontrado");

                if (paciente == null)
                    return BadRequest("Paciente não encontrado");

                // Verificar conflito de horário
                var conflito = await _context.Agendamentos
                    .AnyAsync(a => a.PsicologoId == dto.MedicoId && 
                                  a.DataHora == dto.DataHora &&
                                  a.Status != StatusAgendamento.Cancelado);

                if (conflito)
                    return BadRequest("Já existe um agendamento neste horário para o médico");

                var agendamento = new Agendamento
                {
                    PacienteId = dto.PacienteId,
                    PsicologoId = dto.MedicoId,
                    DataHora = dto.DataHora,
                    DuracaoMinutos = dto.Duracao,
                    Status = (StatusAgendamento)dto.Status,
                    Observacoes = dto.Observacoes,
                    TipoConsulta = dto.TipoConsulta ?? "Consulta"
                };

                _context.Agendamentos.Add(agendamento);
                await _context.SaveChangesAsync();

                _logger.LogInformation($"Agendamento criado para {paciente.Nome} com {medico.Nome} em {dto.DataHora}");

                return CreatedAtAction(nameof(GetAgendamentos), new { }, new
                {
                    id = agendamento.Id,
                    mensagem = "Agendamento criado com sucesso"
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro ao criar agendamento");
                return StatusCode(500, "Erro interno do servidor");
            }
        }

        /// <summary>
        /// Atualizar agendamento existente
        /// </summary>
        [HttpPut("agendamentos/{id}")]
        public async Task<ActionResult> AtualizarAgendamento(int id, [FromBody] AtualizarAgendamentoCalendarioDto dto)
        {
            try
            {
                var agendamento = await _context.Agendamentos
                    .Include(a => a.Paciente)
                    .Include(a => a.Psicologo)
                    .FirstOrDefaultAsync(a => a.Id == id);

                if (agendamento == null)
                    return NotFound("Agendamento não encontrado");

                // Verificar conflito de horário (exceto o próprio agendamento)
                if (dto.DataHora.HasValue || dto.MedicoId.HasValue)
                {
                    var novaDataHora = dto.DataHora ?? agendamento.DataHora;
                    var novoMedicoId = dto.MedicoId ?? agendamento.PsicologoId;

                    var conflito = await _context.Agendamentos
                        .AnyAsync(a => a.Id != id &&
                                      a.PsicologoId == novoMedicoId &&
                                      a.DataHora == novaDataHora &&
                                      a.Status != StatusAgendamento.Cancelado);

                    if (conflito)
                        return BadRequest("Já existe um agendamento neste horário para o médico");
                }

                // Atualizar campos
                if (dto.PacienteId.HasValue)
                    agendamento.PacienteId = dto.PacienteId.Value;

                if (dto.MedicoId.HasValue)
                    agendamento.PsicologoId = dto.MedicoId.Value;

                if (dto.DataHora.HasValue)
                    agendamento.DataHora = dto.DataHora.Value;

                if (dto.Duracao.HasValue)
                    agendamento.DuracaoMinutos = dto.Duracao.Value;

                if (dto.Status.HasValue)
                    agendamento.Status = (StatusAgendamento)dto.Status.Value;

                if (dto.Observacoes != null)
                    agendamento.Observacoes = dto.Observacoes;

                if (dto.TipoConsulta != null)
                    agendamento.TipoConsulta = dto.TipoConsulta;

                await _context.SaveChangesAsync();

                _logger.LogInformation($"Agendamento {id} atualizado para {agendamento.Paciente.Nome}");

                return Ok(new { mensagem = "Agendamento atualizado com sucesso" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro ao atualizar agendamento {Id}", id);
                return StatusCode(500, "Erro interno do servidor");
            }
        }

        /// <summary>
        /// Excluir agendamento
        /// </summary>
        [HttpDelete("agendamentos/{id}")]
        public async Task<ActionResult> ExcluirAgendamento(int id)
        {
            try
            {
                var agendamento = await _context.Agendamentos
                    .Include(a => a.Paciente)
                    .FirstOrDefaultAsync(a => a.Id == id);

                if (agendamento == null)
                    return NotFound("Agendamento não encontrado");

                _context.Agendamentos.Remove(agendamento);
                await _context.SaveChangesAsync();

                _logger.LogInformation($"Agendamento {id} excluído para {agendamento.Paciente.Nome}");

                return Ok(new { mensagem = "Agendamento excluído com sucesso" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro ao excluir agendamento {Id}", id);
                return StatusCode(500, "Erro interno do servidor");
            }
        }
    }
}