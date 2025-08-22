using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ConsultorioPsicologico.Data;
using ConsultorioPsicologico.Models;

namespace ConsultorioPsicologico.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class DashboardController : ControllerBase
    {
        private readonly ConsultorioContext _context;
        
        public DashboardController(ConsultorioContext context)
        {
            _context = context;
        }
        
        [HttpGet]
        public async Task<ActionResult<DashboardDto>> GetDashboard()
        {
            var hoje = DateTime.Now.Date;
            var inicioSemana = hoje.AddDays(-(int)hoje.DayOfWeek);
            var fimSemana = inicioSemana.AddDays(6);
            var inicioMes = new DateTime(hoje.Year, hoje.Month, 1);
            var fimMes = inicioMes.AddMonths(1).AddDays(-1);
            
            var dashboard = new DashboardDto
            {
                // Estatísticas gerais
                TotalPacientesAtivos = await _context.Pacientes.CountAsync(p => p.Ativo),
                TotalConsultasHoje = await _context.Agendamentos
                    .CountAsync(a => a.DataHora.Date == hoje && 
                               a.Status != StatusAgendamento.Cancelado),
                TotalConsultasSemana = await _context.Agendamentos
                    .CountAsync(a => a.DataHora.Date >= inicioSemana && 
                               a.DataHora.Date <= fimSemana &&
                               a.Status != StatusAgendamento.Cancelado),
                TotalConsultasMes = await _context.Agendamentos
                    .CountAsync(a => a.DataHora.Date >= inicioMes && 
                               a.DataHora.Date <= fimMes &&
                               a.Status != StatusAgendamento.Cancelado),
                
                // Próximas consultas
                ProximasConsultas = await _context.Agendamentos
                    .Include(a => a.Paciente)
                    .Where(a => a.DataHora >= DateTime.Now &&
                               a.Status == StatusAgendamento.Agendado)
                    .OrderBy(a => a.DataHora)
                    .Take(5)
                    .Select(a => new ProximaConsultaDto
                    {
                        Id = a.Id,
                        PacienteNome = a.Paciente.Nome,
                        DataHora = a.DataHora,
                        Status = a.Status.ToString()
                    })
                    .ToListAsync(),
                
                // Estatísticas de faltas e remarcações
                TotalFaltasMes = await _context.Agendamentos
                    .CountAsync(a => a.DataHora.Date >= inicioMes && 
                               a.DataHora.Date <= fimMes &&
                               a.Status == StatusAgendamento.Faltou),
                TotalRemarcacoesMes = await _context.Agendamentos
                    .Where(a => a.DataHora.Date >= inicioMes && 
                               a.DataHora.Date <= fimMes)
                    .SumAsync(a => a.NumeroTentativasRemarcacao),
                
                // Pacientes com mais consultas no mês
                PacientesFrequentes = await _context.Agendamentos
                    .Include(a => a.Paciente)
                    .Where(a => a.DataHora.Date >= inicioMes && 
                               a.DataHora.Date <= fimMes &&
                               a.Status == StatusAgendamento.Realizado)
                    .GroupBy(a => new { a.PacienteId, a.Paciente.Nome })
                    .Select(g => new PacienteFrequenteDto
                    {
                        PacienteId = g.Key.PacienteId,
                        Nome = g.Key.Nome,
                        TotalConsultas = g.Count()
                    })
                    .OrderByDescending(p => p.TotalConsultas)
                    .Take(5)
                    .ToListAsync(),
                
                // Consultas por status
                ConsultasPorStatus = await _context.Agendamentos
                    .Where(a => a.DataHora.Date >= inicioMes && 
                               a.DataHora.Date <= fimMes)
                    .GroupBy(a => a.Status)
                    .Select(g => new ConsultaStatusDto
                    {
                        Status = g.Key.ToString(),
                        Quantidade = g.Count()
                    })
                    .ToListAsync(),
                
                // Horários mais procurados
                HorariosMaisProcurados = await _context.Agendamentos
                    .Where(a => a.DataHora.Date >= inicioMes && 
                               a.DataHora.Date <= fimMes &&
                               a.Status != StatusAgendamento.Cancelado)
                    .GroupBy(a => a.DataHora.Hour)
                    .Select(g => new HorarioProcuradoDto
                    {
                        Hora = g.Key,
                        Quantidade = g.Count()
                    })
                    .OrderByDescending(h => h.Quantidade)
                    .Take(5)
                    .ToListAsync()
            };
            
            return dashboard;
        }
        
        [HttpGet("consultas-por-periodo")]
        public async Task<ActionResult<IEnumerable<ConsultaPeriodoDto>>> GetConsultasPorPeriodo(
            [FromQuery] DateTime dataInicio, 
            [FromQuery] DateTime dataFim)
        {
            var consultas = await _context.Agendamentos
                .Where(a => a.DataHora.Date >= dataInicio.Date && 
                           a.DataHora.Date <= dataFim.Date)
                .GroupBy(a => a.DataHora.Date)
                .Select(g => new ConsultaPeriodoDto
                {
                    Data = g.Key,
                    TotalConsultas = g.Count(),
                    ConsultasRealizadas = g.Count(a => a.Status == StatusAgendamento.Realizado),
                    ConsultasCanceladas = g.Count(a => a.Status == StatusAgendamento.Cancelado),
                    Faltas = g.Count(a => a.Status == StatusAgendamento.Faltou)
                })
                .OrderBy(c => c.Data)
                .ToListAsync();
                
            return consultas;
        }
    }
    
    public class DashboardDto
    {
        public int TotalPacientesAtivos { get; set; }
        public int TotalConsultasHoje { get; set; }
        public int TotalConsultasSemana { get; set; }
        public int TotalConsultasMes { get; set; }
        public int TotalFaltasMes { get; set; }
        public int TotalRemarcacoesMes { get; set; }
        
        public List<ProximaConsultaDto> ProximasConsultas { get; set; } = new();
        public List<PacienteFrequenteDto> PacientesFrequentes { get; set; } = new();
        public List<ConsultaStatusDto> ConsultasPorStatus { get; set; } = new();
        public List<HorarioProcuradoDto> HorariosMaisProcurados { get; set; } = new();
    }
    
    public class ProximaConsultaDto
    {
        public int Id { get; set; }
        public string PacienteNome { get; set; } = string.Empty;
        public DateTime DataHora { get; set; }
        public string Status { get; set; } = string.Empty;
    }
    
    public class PacienteFrequenteDto
    {
        public int PacienteId { get; set; }
        public string Nome { get; set; } = string.Empty;
        public int TotalConsultas { get; set; }
    }
    
    public class ConsultaStatusDto
    {
        public string Status { get; set; } = string.Empty;
        public int Quantidade { get; set; }
    }
    
    public class HorarioProcuradoDto
    {
        public int Hora { get; set; }
        public int Quantidade { get; set; }
    }
    
    public class ConsultaPeriodoDto
    {
        public DateTime Data { get; set; }
        public int TotalConsultas { get; set; }
        public int ConsultasRealizadas { get; set; }
        public int ConsultasCanceladas { get; set; }
        public int Faltas { get; set; }
    }
}