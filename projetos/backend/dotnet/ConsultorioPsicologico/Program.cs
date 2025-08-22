using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using ConsultorioPsicologico.Data;
using ConsultorioPsicologico.Services;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
        options.JsonSerializerOptions.WriteIndented = true;
    });
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Entity Framework
builder.Services.AddDbContext<ConsultorioContext>(options =>
    options.UseInMemoryDatabase("ConsultorioPsicologico"));

// Services
builder.Services.AddScoped<IBloqueioHorarioService, BloqueioHorarioService>();
builder.Services.AddScoped<ILembreteService, LembreteService>();
builder.Services.AddScoped<IPermissaoService, PermissaoService>();
builder.Services.AddScoped<IEmailService, EmailService>();

// Background Services
builder.Services.AddHostedService<LembreteBackgroundService>();

// JWT Authentication
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = "ConsultorioPsicologico",
            ValidAudience = "ConsultorioPsicologico",
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes("sua-chave-secreta-muito-longa-e-segura-123456789"))
        };
    });

// CORS para demo
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

var app = builder.Build();

// Configurar para escutar em todos os IPs
var port = Environment.GetEnvironmentVariable("PORT") ?? "5001";
app.Urls.Add($"http://0.0.0.0:{port}");

// Seed data para demo
using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<ConsultorioContext>();
    await SeedData(context);
}

// Configure the HTTP request pipeline.
app.UseSwagger();
app.UseSwaggerUI();

app.UseCors("AllowAll");

// Servir arquivos estáticos (HTML, CSS, JS)
app.UseDefaultFiles();
app.UseStaticFiles();

// Debug: Log para verificar qual arquivo está sendo servido
app.Logger.LogInformation($"WebRoot: {app.Environment.WebRootPath}");

// Redirecionar automaticamente para página de login
app.Use(async (context, next) =>
{
    if (context.Request.Path == "/")
    {
        // Ir para a página de login em vez de dashboard direto
        context.Response.Redirect("/index.html");
        return;
    }
    await next(context);
});

app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();

async Task SeedData(ConsultorioContext context)
{
    // Verificar se já existem dados
    if (context.Psicologos.Any())
        return;
        
    // Criar psicólogo administrador
    var psicologo = new ConsultorioPsicologico.Models.Psicologo
    {
        Nome = "Administrador",
        CRP = "CRP 06/123456",
        Email = "admin@clinica.com",
        Telefone = "(11) 99999-9999",
        Especializacoes = "Terapia Cognitivo-Comportamental, Psicoterapia de Casal, Transtornos de Ansiedade",
        Bio = "Psicólogo clínico com mais de 10 anos de experiência em atendimento individual e de casal. Especialista em Terapia Cognitivo-Comportamental.",
        HorarioInicioTrabalho = new TimeSpan(8, 0, 0),
        HorarioFimTrabalho = new TimeSpan(18, 0, 0),
        IntervaloSessaoMinutos = 50,
        IntervaloEntreSessionsMinutos = 10
    };
    context.Psicologos.Add(psicologo);
    
    // Criar pacientes de exemplo
    var pacientes = new[]
    {
        new ConsultorioPsicologico.Models.Paciente
        {
            Nome = "Maria Silva",
            Email = "maria.silva@email.com",
            Telefone = "(11) 98888-8888",
            DataNascimento = new DateTime(1985, 5, 15),
            CPF = "12345678901",
            Endereco = "Rua das Flores, 123 - São Paulo/SP",
            Profissao = "Professora",
            EstadoCivil = "Casada",
            ReceberLembretes = true,
            HorasAntecedenciaLembrete = 24,
            PrimeiroAcesso = false, // Maria já tem conta completa
            SenhaHash = "5NL5SaQBwE6c0L1BDjHW+BtBOXQVH8RYwY0tGGw3khk=" // Hash da senha "123456" com salt
        },
        new ConsultorioPsicologico.Models.Paciente
        {
            Nome = "João Santos",
            Email = "joao.santos@email.com",
            Telefone = "(11) 97777-7777",
            DataNascimento = new DateTime(1990, 8, 22),
            CPF = "98765432109",
            Endereco = "Av. Paulista, 456 - São Paulo/SP",
            Profissao = "Engenheiro",
            EstadoCivil = "Solteiro",
            ReceberLembretes = true,
            HorasAntecedenciaLembrete = 48
        },
        new ConsultorioPsicologico.Models.Paciente
        {
            Nome = "Ana Costa",
            Email = "ana.costa@email.com",
            Telefone = "(11) 96666-6666",
            DataNascimento = new DateTime(1978, 12, 3),
            CPF = "11122233344",
            Endereco = "Rua da Consolação, 789 - São Paulo/SP",
            Profissao = "Advogada",
            EstadoCivil = "Divorciada",
            ReceberLembretes = true,
            HorasAntecedenciaLembrete = 12
        }
    };
    
    context.Pacientes.AddRange(pacientes);
    await context.SaveChangesAsync();
    
    // Criar prontuários
    var prontuarios = new[]
    {
        new ConsultorioPsicologico.Models.Prontuario
        {
            PacienteId = 1,
            QueixaPrincipal = "Ansiedade excessiva e dificuldades de concentração no trabalho",
            HistoriaDoencaAtual = "Paciente relata início dos sintomas há 6 meses, coincidindo com mudança de cargo",
            HistoricoFamiliar = "Histórico de ansiedade na família materna",
            HistoricoMedico = "Sem comorbidades significativas",
            MedicamentosUso = "Nenhum medicamento contínuo",
            HistoricoSocial = "Casada, dois filhos, relacionamento estável",
            ObjetivosTherapia = "Reduzir sintomas ansiosos, desenvolver estratégias de enfrentamento no trabalho"
        },
        new ConsultorioPsicologico.Models.Prontuario
        {
            PacienteId = 2,
            QueixaPrincipal = "Dificuldades de relacionamento e baixa autoestima",
            HistoriaDoencaAtual = "Padrão de relacionamentos instáveis há anos, sentimentos de inadequação",
            HistoricoFamiliar = "Pais separados quando tinha 10 anos",
            HistoricoMedico = "Histórico de episódio depressivo aos 25 anos",
            MedicamentosUso = "Antidepressivo prescrito pelo psiquiatra",
            HistoricoSocial = "Solteiro, mora sozinho, trabalha em área técnica",
            ObjetivosTherapia = "Melhorar autoestima, desenvolver habilidades sociais, compreender padrões relacionais"
        }
    };
    
    context.Prontuarios.AddRange(prontuarios);
    await context.SaveChangesAsync();
    
    // Criar sessões de exemplo
    var sessoes = new[]
    {
        new ConsultorioPsicologico.Models.SessaoTerapia
        {
            ProntuarioId = 1,
            DataSessao = DateTime.Now.AddDays(-21),
            NumeroSessao = 1,
            ResumoSessao = "Primeira sessão - acolhimento e avaliação inicial. Paciente apresentou queixas relacionadas à ansiedade no ambiente de trabalho.",
            ObjetivosSessao = "Estabelecer rapport, compreender demanda inicial",
            TecnicasUtilizadas = "Entrevista clínica, escuta ativa",
            ObservacoesPaciente = "Paciente colaborativa, motivada para o tratamento",
            PlanoProximaSessao = "Investigar situações específicas que geram ansiedade",
            AvaliacaoProgresso = "Boa adesão inicial"
        },
        new ConsultorioPsicologico.Models.SessaoTerapia
        {
            ProntuarioId = 1,
            DataSessao = DateTime.Now.AddDays(-14),
            NumeroSessao = 2,
            ResumoSessao = "Exploração das situações ansiogênicas no trabalho. Identificação de pensamentos automáticos disfuncionais.",
            ObjetivosSessao = "Mapear gatilhos da ansiedade, iniciar reestruturação cognitiva",
            TecnicasUtilizadas = "Técnicas de TCC, registro de pensamentos",
            ObservacoesPaciente = "Maior consciência dos padrões de pensamento",
            PlanoProximaSessao = "Trabalhar técnicas de relaxamento",
            AvaliacaoProgresso = "Progresso satisfatório"
        }
    };
    
    context.SessoesTerapia.AddRange(sessoes);
    
    // Criar agendamentos de exemplo
    var agendamentos = new[]
    {
        new ConsultorioPsicologico.Models.Agendamento
        {
            PacienteId = 1,
            DataHora = DateTime.Now.AddDays(1).Date.AddHours(9),
            DuracaoMinutos = 50,
            Status = ConsultorioPsicologico.Models.StatusAgendamento.Agendado,
            Observacoes = "Sessão de acompanhamento"
        },
        new ConsultorioPsicologico.Models.Agendamento
        {
            PacienteId = 2,
            DataHora = DateTime.Now.AddDays(2).Date.AddHours(10),
            DuracaoMinutos = 50,
            Status = ConsultorioPsicologico.Models.StatusAgendamento.Agendado,
            Observacoes = "Primeira consulta"
        },
        new ConsultorioPsicologico.Models.Agendamento
        {
            PacienteId = 1,
            DataHora = DateTime.Now.AddDays(8).Date.AddHours(9),
            DuracaoMinutos = 50,
            Status = ConsultorioPsicologico.Models.StatusAgendamento.Agendado,
            SessaoRecorrente = true,
            TipoRecorrencia = ConsultorioPsicologico.Models.TipoRecorrencia.Semanal,
            DataFimRecorrencia = DateTime.Now.AddMonths(3),
            Observacoes = "Sessão recorrente - terapia semanal"
        }
    };
    
    context.Agendamentos.AddRange(agendamentos);
    
    // Criar usuários de exemplo
    var usuarios = new[]
    {
        new ConsultorioPsicologico.Models.Usuario
        {
            Email = "admin@clinica.com",
            SenhaHash = "5NL5SaQBwE6c0L1BDjHW+BtBOXQVH8RYwY0tGGw3khk=", // senha: "123456"
            Tipo = ConsultorioPsicologico.Models.TipoUsuario.Doutor,
            PsicologoId = 1
        },
        new ConsultorioPsicologico.Models.Usuario
        {
            Email = "maria.silva@email.com",
            SenhaHash = "5NL5SaQBwE6c0L1BDjHW+BtBOXQVH8RYwY0tGGw3khk=", // senha: "123456"
            Tipo = ConsultorioPsicologico.Models.TipoUsuario.Paciente,
            PacienteId = 1
        },
        new ConsultorioPsicologico.Models.Usuario
        {
            Email = "joao.santos@email.com",
            SenhaHash = "5NL5SaQBwE6c0L1BDjHW+BtBOXQVH8RYwY0tGGw3khk=", // senha: "123456"
            Tipo = ConsultorioPsicologico.Models.TipoUsuario.Paciente,
            PacienteId = 2
        },
        new ConsultorioPsicologico.Models.Usuario
        {
            Email = "recepcionista@clinica.com",
            SenhaHash = "5NL5SaQBwE6c0L1BDjHW+BtBOXQVH8RYwY0tGGw3khk=", // senha: "123456"
            Tipo = ConsultorioPsicologico.Models.TipoUsuario.Recepcionista,
            NomeCompleto = "Ana Recepcionista",
            Telefone = "(11) 99999-0001",
            Cargo = "Recepcionista Sênior"
        },
        new ConsultorioPsicologico.Models.Usuario
        {
            Email = "admin@clinica.com",
            SenhaHash = "5NL5SaQBwE6c0L1BDjHW+BtBOXQVH8RYwY0tGGw3khk=", // senha: "123456"
            Tipo = ConsultorioPsicologico.Models.TipoUsuario.Administrador,
            NomeCompleto = "Carlos Administrador",
            Telefone = "(11) 99999-0002",
            Cargo = "Administrador do Sistema"
        }
    };
    
    context.Usuarios.AddRange(usuarios);
    
    await context.SaveChangesAsync();
}