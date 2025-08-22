using System.Net;
using System.Net.Mail;
using System.Text;

namespace ConsultorioPsicologico.Services
{
    public class EmailService : IEmailService
    {
        private readonly IConfiguration _configuration;
        private readonly ILogger<EmailService> _logger;

        public EmailService(IConfiguration configuration, ILogger<EmailService> logger)
        {
            _configuration = configuration;
            _logger = logger;
        }

        public async Task<bool> EnviarEmailAsync(string destinatario, string assunto, string corpo, bool ehHtml = true)
        {
            try
            {
                // Para desenvolvimento, apenas logar o email
                if (_configuration.GetValue<bool>("Email:UsarLogParaDesenvolvimento", true))
                {
                    _logger.LogInformation($@"
                        📧 EMAIL SIMULADO:
                        Para: {destinatario}
                        Assunto: {assunto}
                        Corpo: {corpo}");
                    return true;
                }

                // Configuração real do SMTP (descomentado quando configurado)
                /*
                var smtpHost = _configuration["Email:SmtpHost"];
                var smtpPort = _configuration.GetValue<int>("Email:SmtpPort");
                var smtpUser = _configuration["Email:SmtpUser"];
                var smtpPassword = _configuration["Email:SmtpPassword"];
                var remetente = _configuration["Email:Remetente"];

                using var client = new SmtpClient(smtpHost, smtpPort)
                {
                    Credentials = new NetworkCredential(smtpUser, smtpPassword),
                    EnableSsl = true
                };

                var message = new MailMessage
                {
                    From = new MailAddress(remetente, "Consultório Psicológico"),
                    Subject = assunto,
                    Body = corpo,
                    IsBodyHtml = ehHtml,
                    BodyEncoding = Encoding.UTF8,
                    SubjectEncoding = Encoding.UTF8
                };

                message.To.Add(destinatario);
                await client.SendMailAsync(message);
                */

                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Erro ao enviar email para {destinatario}");
                return false;
            }
        }

        public async Task<bool> EnviarNotificacaoPreenchimentoAsync(string emailPaciente, string nomePaciente, string linkAcesso, DateTime validoAte)
        {
            var assunto = "📋 Link para Preenchimento do Prontuário - Consultório";
            
            var corpo = $@"<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background: #667eea; color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }}
        .content {{ background: #f9f9f9; padding: 30px; }}
        .button {{ display: inline-block; padding: 15px 30px; background: #28a745; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }}
        .footer {{ background: #eee; padding: 15px; text-align: center; border-radius: 0 0 10px 10px; font-size: 12px; color: #666; }}
    </style>
</head>
<body>
    <div class=""container"">
        <div class=""header"">
            <h1>🩺 Consultório Psicológico</h1>
        </div>
        <div class=""content"">
            <h2>Olá, {nomePaciente}!</h2>
            <p>Esperamos que esteja bem! 😊</p>
            <p>Para agilizar seu atendimento, preparamos um formulário online para que você possa preencher suas informações com antecedência.</p>
            
            <p><strong>🎯 Por que preencher antecipadamente?</strong></p>
            <ul>
                <li>✅ Consulta mais rápida e eficiente</li>
                <li>✅ Tempo otimizado durante o atendimento</li>
                <li>✅ Melhor preparação do profissional</li>
                <li>✅ Informações organizadas e completas</li>
            </ul>

            <div style=""text-align: center; margin: 30px 0;"">
                <a href=""{linkAcesso}"" class=""button"">📋 Preencher Prontuário Online</a>
            </div>

            <p><strong>⏰ Importante:</strong> Este link é válido até <strong>{validoAte:dd/MM/yyyy} às {validoAte:HH:mm}</strong></p>
            
            <p><strong>🔒 Segurança:</strong> Suas informações são confidenciais e protegidas conforme a LGPD.</p>
            
            <hr style=""margin: 20px 0;"">
            <p><em>Se você tiver dúvidas, entre em contato conosco pelo telefone ou WhatsApp.</em></p>
        </div>
        <div class=""footer"">
            <p>Consultório Psicológico - Cuidando da sua saúde mental com carinho</p>
            <p>Este é um email automático. Por favor, não responda.</p>
        </div>
    </div>
</body>
</html>";

            return await EnviarEmailAsync(emailPaciente, assunto, corpo, true);
        }

        public async Task<bool> EnviarNotificacaoValidacaoAsync(string emailPaciente, string nomePaciente, DateTime dataValidacao)
        {
            var assunto = "✅ Prontuário Validado - Pronto para Consulta";
            
            var corpo = $@"<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background: #28a745; color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }}
        .content {{ background: #f9f9f9; padding: 30px; }}
        .success-box {{ background: #d4edda; border: 1px solid #c3e6cb; padding: 20px; border-radius: 5px; margin: 20px 0; }}
        .footer {{ background: #eee; padding: 15px; text-align: center; border-radius: 0 0 10px 10px; font-size: 12px; color: #666; }}
    </style>
</head>
<body>
    <div class=""container"">
        <div class=""header"">
            <h1>✅ Prontuário Validado</h1>
        </div>
        <div class=""content"">
            <h2>Ótima notícia, {nomePaciente}!</h2>
            
            <div class=""success-box"">
                <h3>🎉 Seu prontuário foi validado com sucesso!</h3>
                <p><strong>Data da validação:</strong> {dataValidacao:dd/MM/yyyy} às {dataValidacao:HH:mm}</p>
            </div>

            <p>Suas informações foram revisadas por nossa equipe e estão todas corretas. Agora seu prontuário está pronto para a consulta!</p>
            
            <p><strong>📋 Próximos passos:</strong></p>
            <ul>
                <li>✅ Prontuário validado e organizado</li>
                <li>📅 Aguardando agendamento da consulta</li>
                <li>🩺 Médico preparado para atendimento otimizado</li>
            </ul>

            <p>Você receberá um lembrete próximo à data da sua consulta com todas as informações necessárias.</p>
            
            <hr style=""margin: 20px 0;"">
            <p><em>Agradecemos por preencher o prontuário antecipadamente! Isso nos ajuda a oferecer um atendimento mais eficiente e personalizado.</em></p>
        </div>
        <div class=""footer"">
            <p>Consultório Psicológico - Cuidando da sua saúde mental com carinho</p>
            <p>Este é um email automático. Por favor, não responda.</p>
        </div>
    </div>
</body>
</html>";

            return await EnviarEmailAsync(emailPaciente, assunto, corpo, true);
        }

        public async Task<bool> EnviarNotificacaoCorrecaoAsync(string emailPaciente, string nomePaciente, string motivoCorrecao, string linkAcesso)
        {
            var assunto = "📝 Solicitação de Correção no Prontuário";
            
            var corpo = $@"<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background: #ffc107; color: #333; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }}
        .content {{ background: #f9f9f9; padding: 30px; }}
        .warning-box {{ background: #fff3cd; border: 1px solid #ffeaa7; padding: 20px; border-radius: 5px; margin: 20px 0; }}
        .button {{ display: inline-block; padding: 15px 30px; background: #ffc107; color: #333; text-decoration: none; border-radius: 5px; margin: 20px 0; }}
        .footer {{ background: #eee; padding: 15px; text-align: center; border-radius: 0 0 10px 10px; font-size: 12px; color: #666; }}
    </style>
</head>
<body>
    <div class=""container"">
        <div class=""header"">
            <h1>📝 Solicitação de Correção</h1>
        </div>
        <div class=""content"">
            <h2>Olá, {nomePaciente}!</h2>
            
            <p>Nossa equipe revisou suas informações e identificou alguns pontos que precisam ser ajustados para garantir o melhor atendimento possível.</p>

            <div class=""warning-box"">
                <h3>🔍 O que precisa ser corrigido:</h3>
                <p><strong>{motivoCorrecao}</strong></p>
            </div>

            <p>Não se preocupe! O processo é rápido e simples. Basta acessar o link abaixo para fazer as correções necessárias:</p>

            <div style=""text-align: center; margin: 30px 0;"">
                <a href=""{linkAcesso}"" class=""button"">✏️ Corrigir Informações</a>
            </div>

            <p><strong>💡 Dica:</strong> Ao corrigir as informações, você garante que sua consulta seja ainda mais eficiente e personalizada.</p>
            
            <hr style=""margin: 20px 0;"">
            <p><em>Se você tiver dúvidas sobre as correções necessárias, entre em contato conosco.</em></p>
        </div>
        <div class=""footer"">
            <p>Consultório Psicológico - Cuidando da sua saúde mental com carinho</p>
            <p>Este é um email automático. Por favor, não responda.</p>
        </div>
    </div>
</body>
</html>";

            return await EnviarEmailAsync(emailPaciente, assunto, corpo, true);
        }

        public async Task<bool> EnviarLembreteConsultaAsync(string emailPaciente, string nomePaciente, DateTime dataConsulta)
        {
            var assunto = "🔔 Lembrete: Sua Consulta é Amanhã!";
            
            var corpo = $@"<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background: #17a2b8; color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }}
        .content {{ background: #f9f9f9; padding: 30px; }}
        .info-box {{ background: #d1ecf1; border: 1px solid #bee5eb; padding: 20px; border-radius: 5px; margin: 20px 0; }}
        .footer {{ background: #eee; padding: 15px; text-align: center; border-radius: 0 0 10px 10px; font-size: 12px; color: #666; }}
    </style>
</head>
<body>
    <div class=""container"">
        <div class=""header"">
            <h1>🔔 Lembrete de Consulta</h1>
        </div>
        <div class=""content"">
            <h2>Olá, {nomePaciente}!</h2>
            
            <p>Este é um lembrete amigável sobre sua consulta agendada.</p>

            <div class=""info-box"">
                <h3>📅 Detalhes da Consulta:</h3>
                <p><strong>Data:</strong> {dataConsulta:dd/MM/yyyy}</p>
                <p><strong>Horário:</strong> {dataConsulta:HH:mm}</p>
                <p><strong>Status:</strong> Confirmada ✅</p>
            </div>

            <p><strong>📋 Lembre-se de:</strong></p>
            <ul>
                <li>✅ Chegar 10 minutos antes do horário</li>
                <li>✅ Trazer documento com foto</li>
                <li>✅ Seu prontuário já está validado e pronto!</li>
                <li>✅ Anotar dúvidas que queira esclarecer</li>
            </ul>

            <p>Estamos ansiosos para atendê-lo(a) e oferecer o melhor cuidado possível!</p>
            
            <hr style=""margin: 20px 0;"">
            <p><em>Precisa remarcar? Entre em contato conosco o quanto antes.</em></p>
        </div>
        <div class=""footer"">
            <p>Consultório Psicológico - Cuidando da sua saúde mental com carinho</p>
            <p>Este é um email automático. Por favor, não responda.</p>
        </div>
    </div>
</body>
</html>";

            return await EnviarEmailAsync(emailPaciente, assunto, corpo, true);
        }

        public async Task<bool> EnviarConfirmacaoAgendamentoAsync(string emailPaciente, string nomePaciente, DateTime dataConsulta)
        {
            var assunto = "📅 Agendamento Confirmado - Consulta Marcada";
            
            var corpo = $@"<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background: #28a745; color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }}
        .content {{ background: #f9f9f9; padding: 30px; }}
        .success-box {{ background: #d4edda; border: 1px solid #c3e6cb; padding: 20px; border-radius: 5px; margin: 20px 0; }}
        .footer {{ background: #eee; padding: 15px; text-align: center; border-radius: 0 0 10px 10px; font-size: 12px; color: #666; }}
    </style>
</head>
<body>
    <div class=""container"">
        <div class=""header"">
            <h1>📅 Consulta Agendada</h1>
        </div>
        <div class=""content"">
            <h2>Parabéns, {nomePaciente}!</h2>
            
            <p>Sua consulta foi agendada com sucesso! 🎉</p>

            <div class=""success-box"">
                <h3>📋 Detalhes do Agendamento:</h3>
                <p><strong>Data:</strong> {dataConsulta:dd/MM/yyyy}</p>
                <p><strong>Horário:</strong> {dataConsulta:HH:mm}</p>
                <p><strong>Status:</strong> Confirmada ✅</p>
            </div>

            <p><strong>📌 Importante:</strong></p>
            <ul>
                <li>✅ Agendamento confirmado em nossa agenda</li>
                <li>🔔 Você receberá um lembrete 1 dia antes</li>
                <li>📋 Seu prontuário estará pronto para a consulta</li>
                <li>📞 Qualquer dúvida, entre em contato conosco</li>
            </ul>

            <p>Muito obrigado por escolher nossos serviços. Estamos comprometidos em oferecer o melhor atendimento possível!</p>
            
            <hr style=""margin: 20px 0;"">
            <p><em>Precisa remarcar? Entre em contato conosco com antecedência.</em></p>
        </div>
        <div class=""footer"">
            <p>Consultório Psicológico - Cuidando da sua saúde mental com carinho</p>
            <p>Este é um email automático. Por favor, não responda.</p>
        </div>
    </div>
</body>
</html>";

            return await EnviarEmailAsync(emailPaciente, assunto, corpo, true);
        }

        public async Task<bool> EnviarNotificacaoCheckinAsync(string emailRecepcionista, string nomePaciente, DateTime horarioChegada)
        {
            var assunto = $"🏥 Check-in Realizado - {nomePaciente}";
            
            var corpo = $@"<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background: #17a2b8; color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }}
        .content {{ background: #f9f9f9; padding: 30px; }}
        .info-box {{ background: #d1ecf1; border: 1px solid #bee5eb; padding: 20px; border-radius: 5px; margin: 20px 0; }}
        .footer {{ background: #eee; padding: 15px; text-align: center; border-radius: 0 0 10px 10px; font-size: 12px; color: #666; }}
    </style>
</head>
<body>
    <div class=""container"">
        <div class=""header"">
            <h1>🏥 Paciente Chegou</h1>
        </div>
        <div class=""content"">
            <h2>Notificação de Check-in</h2>
            
            <p>Um paciente acabou de realizar check-in no sistema.</p>

            <div class=""info-box"">
                <h3>📋 Detalhes:</h3>
                <p><strong>Paciente:</strong> {nomePaciente}</p>
                <p><strong>Horário de chegada:</strong> {horarioChegada:dd/MM/yyyy} às {horarioChegada:HH:mm}</p>
                <p><strong>Status:</strong> Aguardando atendimento</p>
            </div>

            <p><strong>📌 Ações necessárias:</strong></p>
            <ul>
                <li>✅ Verificar posição na fila</li>
                <li>📋 Confirmar dados do paciente</li>
                <li>🩺 Preparar prontuário para consulta</li>
                <li>👨‍⚕️ Notificar médico quando apropriado</li>
            </ul>

            <p>O paciente está aguardando na recepção para ser chamado.</p>
        </div>
        <div class=""footer"">
            <p>Sistema de Consultório Psicológico - Notificação Automática</p>
        </div>
    </div>
</body>
</html>";

            return await EnviarEmailAsync(emailRecepcionista, assunto, corpo, true);
        }
    }
}