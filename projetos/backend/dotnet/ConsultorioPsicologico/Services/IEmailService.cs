namespace ConsultorioPsicologico.Services
{
    public interface IEmailService
    {
        Task<bool> EnviarEmailAsync(string destinatario, string assunto, string corpo, bool ehHtml = true);
        Task<bool> EnviarNotificacaoPreenchimentoAsync(string emailPaciente, string nomePaciente, string linkAcesso, DateTime validoAte);
        Task<bool> EnviarNotificacaoValidacaoAsync(string emailPaciente, string nomePaciente, DateTime dataValidacao);
        Task<bool> EnviarNotificacaoCorrecaoAsync(string emailPaciente, string nomePaciente, string motivoCorrecao, string linkAcesso);
        Task<bool> EnviarLembreteConsultaAsync(string emailPaciente, string nomePaciente, DateTime dataConsulta);
        Task<bool> EnviarConfirmacaoAgendamentoAsync(string emailPaciente, string nomePaciente, DateTime dataConsulta);
        Task<bool> EnviarNotificacaoCheckinAsync(string emailRecepcionista, string nomePaciente, DateTime horarioChegada);
    }
}