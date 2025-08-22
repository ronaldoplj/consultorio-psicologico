using Microsoft.EntityFrameworkCore;
using ConsultorioPsicologico.Data;
using ConsultorioPsicologico.Models;

namespace ConsultorioPsicologico.Services
{
    public class LembreteBackgroundService : BackgroundService
    {
        private readonly IServiceProvider _serviceProvider;
        private readonly ILogger<LembreteBackgroundService> _logger;

        public LembreteBackgroundService(IServiceProvider serviceProvider, ILogger<LembreteBackgroundService> logger)
        {
            _serviceProvider = serviceProvider;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("🔔 Serviço de Lembretes iniciado");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await VerificarLembretes();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Erro ao verificar lembretes");
                }

                // Verificar a cada hora
                await Task.Delay(TimeSpan.FromHours(1), stoppingToken);
            }
        }

        private async Task VerificarLembretes()
        {
            using var scope = _serviceProvider.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<ConsultorioContext>();
            var emailService = scope.ServiceProvider.GetRequiredService<IEmailService>();

            var agora = DateTime.Now;
            var amanha = agora.Date.AddDays(1);

            _logger.LogInformation($"🔍 Verificando lembretes para consultas em {amanha:dd/MM/yyyy}");

            // Buscar agendamentos para amanhã 
            var agendamentosParaLembrete = await context.Agendamentos
                .Include(a => a.Paciente)
                .Where(a => 
                    a.DataHora.Date == amanha && 
                    a.Status == StatusAgendamento.Agendado &&
                    a.Paciente.ReceberLembretes)
                .ToListAsync();

            _logger.LogInformation($"📧 Encontrados {agendamentosParaLembrete.Count} agendamentos para envio de lembrete");

            foreach (var agendamento in agendamentosParaLembrete)
            {
                try
                {
                    // Verificar se está dentro do horário de antecedência preferido do paciente
                    var horasAteConsulta = (agendamento.DataHora - agora).TotalHours;
                    
                    if (horasAteConsulta <= agendamento.Paciente.HorasAntecedenciaLembrete)
                    {
                        var sucesso = await emailService.EnviarLembreteConsultaAsync(
                            agendamento.Paciente.Email,
                            agendamento.Paciente.Nome,
                            agendamento.DataHora
                        );

                        if (sucesso)
                        {
                            _logger.LogInformation($"✅ Lembrete enviado para {agendamento.Paciente.Nome} - Consulta {agendamento.DataHora:dd/MM/yyyy HH:mm}");
                        }
                        else
                        {
                            _logger.LogWarning($"❌ Falha ao enviar lembrete para {agendamento.Paciente.Nome}");
                        }
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, $"Erro ao enviar lembrete para paciente {agendamento.Paciente.Nome}");
                }
            }
        }
    }
}