using ConsultorioPsicologico.Data;
using ConsultorioPsicologico.Models;
using Microsoft.EntityFrameworkCore;

namespace ConsultorioPsicologico.Services
{
    public interface ILembreteService
    {
        Task EnviarLembretesAutomaticos();
        Task<List<Lembrete>> GerarLembretes(DateTime dataReferencia);
        Task MarcarLembreteEnviado(int lembreteId);
    }
    
    public class LembreteService : ILembreteService
    {
        private readonly ConsultorioContext _context;
        
        public LembreteService(ConsultorioContext context)
        {
            _context = context;
        }
        
        public async Task<List<Lembrete>> GerarLembretes(DateTime dataReferencia)
        {
            var agendamentos = await _context.Agendamentos
                .Include(a => a.Paciente)
                .Where(a => a.DataHora.Date == dataReferencia.Date &&
                           a.Status == StatusAgendamento.Agendado &&
                           a.Paciente.ReceberLembretes)
                .ToListAsync();
            
            var lembretes = new List<Lembrete>();
            
            foreach (var agendamento in agendamentos)
            {
                var horasAntecedencia = agendamento.Paciente.HorasAntecedenciaLembrete;
                var dataHoraLembrete = agendamento.DataHora.AddHours(-horasAntecedencia);
                
                // Só gerar lembretes futuros
                if (dataHoraLembrete > DateTime.Now)
                {
                    // Verificar se já existe lembrete para este agendamento
                    var lembreteExistente = await _context.Lembretes
                        .AnyAsync(l => l.AgendamentoId == agendamento.Id);
                    
                    if (!lembreteExistente)
                    {
                        var lembrete = new Lembrete
                        {
                            AgendamentoId = agendamento.Id,
                            PacienteId = agendamento.PacienteId,
                            DataHoraEnvio = dataHoraLembrete,
                            TipoLembrete = TipoLembrete.ConsultaAgendada,
                            Status = StatusLembrete.Pendente,
                            Titulo = "Lembrete de Consulta",
                            Mensagem = GerarMensagemLembrete(agendamento),
                            DataCriacao = DateTime.Now
                        };
                        
                        lembretes.Add(lembrete);
                    }
                }
            }
            
            if (lembretes.Any())
            {
                _context.Lembretes.AddRange(lembretes);
                await _context.SaveChangesAsync();
            }
            
            return lembretes;
        }
        
        public async Task EnviarLembretesAutomaticos()
        {
            var lembretesParaEnviar = await _context.Lembretes
                .Include(l => l.Paciente)
                .Include(l => l.Agendamento)
                .Where(l => l.Status == StatusLembrete.Pendente &&
                           l.DataHoraEnvio <= DateTime.Now)
                .ToListAsync();
            
            foreach (var lembrete in lembretesParaEnviar)
            {
                try
                {
                    // Aqui você integraria com um serviço de envio de SMS/Email/WhatsApp
                    await EnviarLembrete(lembrete);
                    
                    lembrete.Status = StatusLembrete.Enviado;
                    lembrete.DataEnvio = DateTime.Now;
                }
                catch (Exception ex)
                {
                    lembrete.Status = StatusLembrete.Erro;
                    lembrete.MensagemErro = ex.Message;
                }
            }
            
            await _context.SaveChangesAsync();
        }
        
        public async Task MarcarLembreteEnviado(int lembreteId)
        {
            var lembrete = await _context.Lembretes.FindAsync(lembreteId);
            if (lembrete != null)
            {
                lembrete.Status = StatusLembrete.Enviado;
                lembrete.DataEnvio = DateTime.Now;
                await _context.SaveChangesAsync();
            }
        }
        
        private string GerarMensagemLembrete(Agendamento agendamento)
        {
            return $"Olá {agendamento.Paciente.Nome}, " +
                   $"este é um lembrete da sua consulta psicológica marcada para " +
                   $"{agendamento.DataHora:dd/MM/yyyy} às {agendamento.DataHora:HH:mm}. " +
                   $"Nosso consultório aguarda você! " +
                   $"Em caso de necessidade de remarcação, entre em contato conosco.";
        }
        
        private async Task EnviarLembrete(Lembrete lembrete)
        {
            // Simulação de envio - aqui você integraria com:
            // - SMS (Twilio, AWS SNS)
            // - Email (SendGrid, AWS SES)
            // - WhatsApp Business API
            
            Console.WriteLine($"Enviando lembrete para {lembrete.Paciente.Nome} ({lembrete.Paciente.Telefone}):");
            Console.WriteLine($"Assunto: {lembrete.Titulo}");
            Console.WriteLine($"Mensagem: {lembrete.Mensagem}");
            
            // Simular delay de envio
            await Task.Delay(1000);
        }
    }
    
    public class Lembrete
    {
        public int Id { get; set; }
        
        public int AgendamentoId { get; set; }
        public Agendamento Agendamento { get; set; } = null!;
        
        public int PacienteId { get; set; }
        public Paciente Paciente { get; set; } = null!;
        
        public DateTime DataHoraEnvio { get; set; }
        public DateTime? DataEnvio { get; set; }
        
        public TipoLembrete TipoLembrete { get; set; }
        public StatusLembrete Status { get; set; }
        
        public string Titulo { get; set; } = string.Empty;
        public string Mensagem { get; set; } = string.Empty;
        public string? MensagemErro { get; set; }
        
        public DateTime DataCriacao { get; set; }
    }
    
    public enum TipoLembrete
    {
        ConsultaAgendada,
        ConsultaRemarcada,
        ConsultaCancelada,
        LembretePersonalizado
    }
    
    public enum StatusLembrete
    {
        Pendente,
        Enviado,
        Erro,
        Cancelado
    }
}