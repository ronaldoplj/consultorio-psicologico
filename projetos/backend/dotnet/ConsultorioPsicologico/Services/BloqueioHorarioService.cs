using ConsultorioPsicologico.Data;
using ConsultorioPsicologico.Models;
using Microsoft.EntityFrameworkCore;

namespace ConsultorioPsicologico.Services
{
    public interface IBloqueioHorarioService
    {
        Task<List<DateTime>> GerarHorariosDisponiveis(DateTime data, int duracaoMinutos = 50);
        Task<bool> BloquearHorario(DateTime dataHora, int duracaoMinutos, string motivo);
        Task<List<BloqueioHorario>> GetBloqueios(DateTime dataInicio, DateTime dataFim);
        Task RemoverBloqueio(int bloqueioId);
    }
    
    public class BloqueioHorarioService : IBloqueioHorarioService
    {
        private readonly ConsultorioContext _context;
        
        public BloqueioHorarioService(ConsultorioContext context)
        {
            _context = context;
        }
        
        public async Task<List<DateTime>> GerarHorariosDisponiveis(DateTime data, int duracaoMinutos = 50)
        {
            // Buscar configurações do psicólogo (horário de trabalho)
            var psicologo = await _context.Psicologos.FirstOrDefaultAsync();
            var horarioInicio = psicologo?.HorarioInicioTrabalho ?? new TimeSpan(8, 0, 0);
            var horarioFim = psicologo?.HorarioFimTrabalho ?? new TimeSpan(18, 0, 0);
            var intervaloEntreSessionsMinutos = psicologo?.IntervaloEntreSessionsMinutos ?? 10;
            
            // Buscar agendamentos ocupados
            var agendamentosOcupados = await _context.Agendamentos
                .Where(a => a.DataHora.Date == data.Date && 
                           a.Status != StatusAgendamento.Cancelado)
                .Select(a => new { a.DataHora, a.DuracaoMinutos })
                .ToListAsync();
                
            // Buscar bloqueios de horário
            var bloqueios = await _context.BloqueiosHorario
                .Where(b => b.DataInicio.Date == data.Date)
                .Select(b => new { b.DataInicio, b.DataFim })
                .ToListAsync();
            
            var horariosDisponiveis = new List<DateTime>();
            var horarioAtual = data.Date.Add(horarioInicio);
            var horarioLimite = data.Date.Add(horarioFim);
            
            while (horarioAtual.AddMinutes(duracaoMinutos) <= horarioLimite)
            {
                var horarioFimSessao = horarioAtual.AddMinutes(duracaoMinutos);
                
                // Verificar conflito com agendamentos
                var conflitosAgendamentos = agendamentosOcupados.Any(a =>
                    (horarioAtual < a.DataHora.AddMinutes(a.DuracaoMinutos) && horarioFimSessao > a.DataHora));
                
                // Verificar conflito com bloqueios
                var conflitosBloqueios = bloqueios.Any(b =>
                    (horarioAtual < b.DataFim && horarioFimSessao > b.DataInicio));
                
                if (!conflitosAgendamentos && !conflitosBloqueios)
                {
                    horariosDisponiveis.Add(horarioAtual);
                }
                
                horarioAtual = horarioAtual.AddMinutes(duracaoMinutos + intervaloEntreSessionsMinutos);
            }
            
            return horariosDisponiveis;
        }
        
        public async Task<bool> BloquearHorario(DateTime dataHora, int duracaoMinutos, string motivo)
        {
            // Verificar se já existe algum agendamento no horário
            var conflito = await _context.Agendamentos
                .AnyAsync(a => a.DataHora.Date == dataHora.Date &&
                              a.Status != StatusAgendamento.Cancelado &&
                              ((dataHora >= a.DataHora && dataHora < a.DataHora.AddMinutes(a.DuracaoMinutos)) ||
                               (dataHora.AddMinutes(duracaoMinutos) > a.DataHora && dataHora < a.DataHora.AddMinutes(a.DuracaoMinutos))));
            
            if (conflito)
                return false;
            
            var bloqueio = new BloqueioHorario
            {
                DataInicio = dataHora,
                DataFim = dataHora.AddMinutes(duracaoMinutos),
                Motivo = motivo,
                DataCriacao = DateTime.Now
            };
            
            _context.BloqueiosHorario.Add(bloqueio);
            await _context.SaveChangesAsync();
            
            return true;
        }
        
        public async Task<List<BloqueioHorario>> GetBloqueios(DateTime dataInicio, DateTime dataFim)
        {
            return await _context.BloqueiosHorario
                .Where(b => b.DataInicio >= dataInicio && b.DataFim <= dataFim.AddDays(1))
                .OrderBy(b => b.DataInicio)
                .ToListAsync();
        }
        
        public async Task RemoverBloqueio(int bloqueioId)
        {
            var bloqueio = await _context.BloqueiosHorario.FindAsync(bloqueioId);
            if (bloqueio != null)
            {
                _context.BloqueiosHorario.Remove(bloqueio);
                await _context.SaveChangesAsync();
            }
        }
    }
    
    public class BloqueioHorario
    {
        public int Id { get; set; }
        public DateTime DataInicio { get; set; }
        public DateTime DataFim { get; set; }
        public string Motivo { get; set; } = string.Empty;
        public DateTime DataCriacao { get; set; }
    }
}