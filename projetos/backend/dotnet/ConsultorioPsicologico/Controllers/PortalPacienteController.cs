using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ConsultorioPsicologico.Data;
using ConsultorioPsicologico.Models;
using ConsultorioPsicologico.DTOs;
using System.Security.Cryptography;
using System.Text;

namespace ConsultorioPsicologico.Controllers
{
    [ApiController]
    [Route("api/portal-paciente")]
    public class PortalPacienteController : ControllerBase
    {
        private readonly ConsultorioContext _context;
        private readonly ILogger<PortalPacienteController> _logger;

        public PortalPacienteController(ConsultorioContext context, ILogger<PortalPacienteController> logger)
        {
            _context = context;
            _logger = logger;
        }

        /// <summary>
        /// Login do paciente no portal usando CPF e Data de Nascimento
        /// </summary>
        [HttpPost("login")]
        public async Task<ActionResult<LoginPortalResponseDto>> Login(LoginPortalPacienteDto loginDto)
        {
            try
            {
                // Buscar paciente por CPF e Data de Nascimento
                var paciente = await _context.Pacientes
                    .Include(p => p.Prontuarios)
                    .FirstOrDefaultAsync(p => 
                        p.CPF == loginDto.CPF && 
                        p.DataNascimento.Date == loginDto.DataNascimento.Date &&
                        p.Ativo);

                if (paciente == null)
                {
                    return BadRequest("Paciente não encontrado ou dados incorretos");
                }

                // Verificar se existe prontuário
                var prontuario = paciente.Prontuarios.FirstOrDefault();
                var jaPreenchido = prontuario?.PacientePreencheuAnamnese ?? false;

                var response = new LoginPortalResponseDto
                {
                    Token = GerarTokenTemporario(paciente.Id),
                    PacienteId = paciente.Id,
                    NomePaciente = paciente.Nome,
                    ProntuarioJaPreenchido = jaPreenchido,
                    DataPreenchimento = prontuario?.DataPreenchimentoPaciente,
                    StatusProntuario = prontuario?.Status ?? StatusProntuario.Criado
                };

                _logger.LogInformation($"Paciente {paciente.Nome} logou no portal");
                return Ok(response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro no login do portal do paciente");
                return StatusCode(500, "Erro interno do servidor");
            }
        }

        /// <summary>
        /// Obter dados pessoais atuais do paciente
        /// </summary>
        [HttpGet("dados-pessoais/{pacienteId}")]
        public async Task<ActionResult<DadosPessoaisPacienteDto>> GetDadosPessoais(int pacienteId)
        {
            var paciente = await _context.Pacientes.FindAsync(pacienteId);
            if (paciente == null)
                return NotFound("Paciente não encontrado");

            var prontuario = await _context.Prontuarios
                .FirstOrDefaultAsync(p => p.PacienteId == pacienteId);

            var dadosDto = new DadosPessoaisPacienteDto
            {
                Nome = paciente.Nome,
                Email = paciente.Email,
                Telefone = paciente.Telefone,
                Endereco = paciente.Endereco,
                Profissao = paciente.Profissao,
                EstadoCivil = paciente.EstadoCivil,
                ContatoEmergencia = prontuario?.ContatoEmergencia,
                TelefoneEmergencia = prontuario?.TelefoneEmergencia,
                ReceberLembretes = paciente.ReceberLembretes,
                HorasAntecedenciaLembrete = paciente.HorasAntecedenciaLembrete
            };

            return Ok(dadosDto);
        }

        /// <summary>
        /// Atualizar dados pessoais do paciente
        /// </summary>
        [HttpPut("dados-pessoais/{pacienteId}")]
        public async Task<ActionResult> AtualizarDadosPessoais(int pacienteId, DadosPessoaisPacienteDto dadosDto)
        {
            var paciente = await _context.Pacientes.FindAsync(pacienteId);
            if (paciente == null)
                return NotFound("Paciente não encontrado");

            // Atualizar dados do paciente
            paciente.Nome = dadosDto.Nome;
            paciente.Email = dadosDto.Email;
            paciente.Telefone = dadosDto.Telefone;
            paciente.Endereco = dadosDto.Endereco ?? "";
            paciente.Profissao = dadosDto.Profissao ?? "";
            paciente.EstadoCivil = dadosDto.EstadoCivil ?? "";
            paciente.ReceberLembretes = dadosDto.ReceberLembretes;
            paciente.HorasAntecedenciaLembrete = dadosDto.HorasAntecedenciaLembrete;

            // Atualizar/criar prontuário com dados de emergência
            var prontuario = await _context.Prontuarios
                .FirstOrDefaultAsync(p => p.PacienteId == pacienteId);
            
            if (prontuario == null)
            {
                prontuario = new Prontuario
                {
                    PacienteId = pacienteId,
                    Status = StatusProntuario.AguardandoPaciente
                };
                _context.Prontuarios.Add(prontuario);
            }

            prontuario.ContatoEmergencia = dadosDto.ContatoEmergencia;
            prontuario.TelefoneEmergencia = dadosDto.TelefoneEmergencia;

            await _context.SaveChangesAsync();

            _logger.LogInformation($"Dados pessoais atualizados para paciente {paciente.Nome}");
            return Ok(new { Mensagem = "Dados pessoais atualizados com sucesso" });
        }

        /// <summary>
        /// Obter anamnese atual do paciente (se já preenchida)
        /// </summary>
        [HttpGet("anamnese/{pacienteId}")]
        public async Task<ActionResult<AnamnesePacienteDto>> GetAnamnese(int pacienteId)
        {
            var prontuario = await _context.Prontuarios
                .FirstOrDefaultAsync(p => p.PacienteId == pacienteId);

            if (prontuario == null)
                return NotFound("Prontuário não encontrado");

            var anamneseDto = new AnamnesePacienteDto
            {
                QueixaPrincipal = prontuario.QueixaPrincipal ?? "",
                SintomasAtuais = prontuario.SintomasAtuais,
                HistoricoFamiliarBasico = prontuario.HistoricoFamiliar,
                MedicamentosAtuais = prontuario.MedicamentosAtuaisPaciente,
                EscalaDor = prontuario.EscalaDor,
                ExpectativasConsulta = prontuario.ExpectativasConsulta,
                InformacoesAdicionais = prontuario.InformacoesAdicionaisPaciente
            };

            return Ok(anamneseDto);
        }

        /// <summary>
        /// Salvar anamnese preenchida pelo paciente
        /// </summary>
        [HttpPost("anamnese/{pacienteId}")]
        public async Task<ActionResult> SalvarAnamnese(int pacienteId, AnamnesePacienteDto anamneseDto)
        {
            var prontuario = await _context.Prontuarios
                .FirstOrDefaultAsync(p => p.PacienteId == pacienteId);

            if (prontuario == null)
            {
                prontuario = new Prontuario
                {
                    PacienteId = pacienteId,
                    Status = StatusProntuario.AguardandoPaciente
                };
                _context.Prontuarios.Add(prontuario);
            }

            // Preencher anamnese
            prontuario.QueixaPrincipal = anamneseDto.QueixaPrincipal;
            prontuario.SintomasAtuais = anamneseDto.SintomasAtuais;
            prontuario.HistoricoFamiliar = anamneseDto.HistoricoFamiliarBasico;
            prontuario.MedicamentosAtuaisPaciente = anamneseDto.MedicamentosAtuais;
            prontuario.EscalaDor = anamneseDto.EscalaDor;
            prontuario.ExpectativasConsulta = anamneseDto.ExpectativasConsulta;
            prontuario.InformacoesAdicionaisPaciente = anamneseDto.InformacoesAdicionais;

            // Marcar como preenchido pelo paciente
            prontuario.PacientePreencheuAnamnese = true;
            prontuario.DataPreenchimentoPaciente = DateTime.Now;
            prontuario.Status = StatusProntuario.PacientePreencheu;

            await _context.SaveChangesAsync();

            var paciente = await _context.Pacientes.FindAsync(pacienteId);
            _logger.LogInformation($"Anamnese preenchida pelo paciente {paciente?.Nome}");

            return Ok(new { 
                Mensagem = "Anamnese salva com sucesso! A equipe médica foi notificada.",
                Status = "PacientePreencheu"
            });
        }

        /// <summary>
        /// Obter status atual do preenchimento
        /// </summary>
        [HttpGet("status/{pacienteId}")]
        public async Task<ActionResult<StatusPreenchimentoDto>> GetStatusPreenchimento(int pacienteId)
        {
            var paciente = await _context.Pacientes.FindAsync(pacienteId);
            if (paciente == null)
                return NotFound("Paciente não encontrado");

            var prontuario = await _context.Prontuarios
                .FirstOrDefaultAsync(p => p.PacienteId == pacienteId);

            var proximaConsulta = await _context.Agendamentos
                .Where(a => a.PacienteId == pacienteId && a.DataHora > DateTime.Now)
                .OrderBy(a => a.DataHora)
                .FirstOrDefaultAsync();

            var status = new StatusPreenchimentoDto
            {
                Status = prontuario?.Status ?? StatusProntuario.Criado,
                DadosPessoaisCompletos = !string.IsNullOrEmpty(paciente.Email) && !string.IsNullOrEmpty(paciente.Telefone),
                AnamneseCompleta = prontuario?.PacientePreencheuAnamnese ?? false,
                TriagemCompleta = prontuario?.PacientePreencheuAnamnese ?? false, // Por enquanto igual à anamnese
                DataPreenchimento = prontuario?.DataPreenchimentoPaciente,
                ProximaConsulta = proximaConsulta?.DataHora,
                MensagemStatus = GetMensagemStatus(prontuario?.Status ?? StatusProntuario.Criado)
            };

            return Ok(status);
        }

        /// <summary>
        /// Finalizar preenchimento do paciente
        /// </summary>
        [HttpPost("finalizar/{pacienteId}")]
        public async Task<ActionResult> FinalizarPreenchimento(int pacienteId)
        {
            var prontuario = await _context.Prontuarios
                .FirstOrDefaultAsync(p => p.PacienteId == pacienteId);

            if (prontuario == null)
                return NotFound("Prontuário não encontrado");

            if (!prontuario.PacientePreencheuAnamnese)
                return BadRequest("Anamnese deve ser preenchida antes de finalizar");

            prontuario.Status = StatusProntuario.PacientePreencheu; // Vai para validação da recepcionista
            await _context.SaveChangesAsync();

            // Aqui poderia enviar notificação para a recepcionista
            var paciente = await _context.Pacientes.FindAsync(pacienteId);
            _logger.LogInformation($"Preenchimento finalizado pelo paciente {paciente?.Nome}");

            return Ok(new { 
                Mensagem = "Preenchimento finalizado! Aguarde a validação da nossa equipe.",
                Status = "ValidadoRecepcionista"
            });
        }

        #region Métodos Auxiliares

        private string GerarTokenTemporario(int pacienteId)
        {
            // Token simples por enquanto - em produção usar JWT
            var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            var data = $"{pacienteId}:{timestamp}";
            var bytes = Encoding.UTF8.GetBytes(data);
            return Convert.ToBase64String(bytes);
        }

        private string GetMensagemStatus(StatusProntuario status)
        {
            return status switch
            {
                StatusProntuario.Criado => "Bem-vindo! Complete seus dados para agilizar sua consulta.",
                StatusProntuario.AguardandoPaciente => "Aguardando preenchimento dos dados pessoais.",
                StatusProntuario.PacientePreencheu => "Dados recebidos! Nossa equipe está validando suas informações.",
                StatusProntuario.ValidadoRecepcionista => "Dados validados! Aguardando sua consulta.",
                StatusProntuario.ProntoConsulta => "Tudo pronto para sua consulta!",
                StatusProntuario.EmConsulta => "Consulta em andamento.",
                StatusProntuario.Finalizado => "Consulta finalizada. Obrigado!",
                _ => "Status desconhecido."
            };
        }

        #endregion
        
        #region Novo Sistema de Login Email + Senha
        
        /// <summary>
        /// Verificar se email existe e se é primeiro acesso
        /// </summary>
        [HttpPost("verificar-email")]
        public async Task<ActionResult<VerificarEmailResponseDto>> VerificarEmail(VerificarEmailDto dto)
        {
            try
            {
                var paciente = await _context.Pacientes
                    .FirstOrDefaultAsync(p => p.Email.ToLower() == dto.Email.ToLower() && p.Ativo);

                if (paciente == null)
                {
                    return Ok(new VerificarEmailResponseDto
                    {
                        PacienteExiste = false,
                        PrimeiroAcesso = false, // Não é primeiro acesso, é cadastro novo!
                        NomePaciente = null
                    });
                }

                return Ok(new VerificarEmailResponseDto
                {
                    PacienteExiste = true,
                    PrimeiroAcesso = paciente.PrimeiroAcesso,
                    NomePaciente = paciente.Nome
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro ao verificar email {Email}", dto.Email);
                return StatusCode(500, "Erro interno do servidor");
            }
        }

        /// <summary>
        /// Login com email e senha (para pacientes que já definiram senha)
        /// </summary>
        [HttpPost("login-email")]
        public async Task<ActionResult<LoginPortalResponseDto>> LoginComEmailSenha(LoginEmailSenhaDto dto)
        {
            try
            {
                var paciente = await _context.Pacientes
                    .Include(p => p.Prontuarios)
                    .FirstOrDefaultAsync(p => 
                        p.Email.ToLower() == dto.Email.ToLower() && 
                        p.Ativo);

                if (paciente == null || paciente.PrimeiroAcesso || string.IsNullOrEmpty(paciente.SenhaHash))
                {
                    return BadRequest("Email não encontrado ou é necessário definir senha no primeiro acesso");
                }

                if (!VerificarSenha(dto.Senha, paciente.SenhaHash))
                {
                    return BadRequest("Senha incorreta");
                }

                // Atualizar último login
                paciente.DataUltimoLogin = DateTime.Now;
                await _context.SaveChangesAsync();

                var prontuario = paciente.Prontuarios.FirstOrDefault();
                var jaPreenchido = prontuario?.PacientePreencheuAnamnese ?? false;

                var response = new LoginPortalResponseDto
                {
                    Token = GerarTokenTemporario(paciente.Id),
                    PacienteId = paciente.Id,
                    NomePaciente = paciente.Nome,
                    ProntuarioJaPreenchido = jaPreenchido,
                    DataPreenchimento = prontuario?.DataPreenchimentoPaciente,
                    StatusProntuario = prontuario?.Status ?? StatusProntuario.Criado
                };

                _logger.LogInformation($"Paciente {paciente.Nome} logou no portal com email");
                return Ok(response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro no login com email {Email}", dto.Email);
                return StatusCode(500, "Erro interno do servidor");
            }
        }

        /// <summary>
        /// Primeiro acesso: validar dados e definir senha
        /// </summary>
        [HttpPost("primeiro-acesso")]
        public async Task<ActionResult<LoginPortalResponseDto>> PrimeiroAcesso(PrimeiroAcessoDto dto)
        {
            try
            {
                // Buscar paciente por email, CPF e data de nascimento
                var paciente = await _context.Pacientes
                    .Include(p => p.Prontuarios)
                    .FirstOrDefaultAsync(p => 
                        p.Email.ToLower() == dto.Email.ToLower() &&
                        p.CPF == dto.CPF &&
                        p.DataNascimento.Date == dto.DataNascimento.Date &&
                        p.Ativo);

                if (paciente == null)
                {
                    return BadRequest("Dados não conferem com nossos registros. Verifique email, CPF e data de nascimento.");
                }

                if (!paciente.PrimeiroAcesso)
                {
                    return BadRequest("Este paciente já definiu sua senha. Use o login normal.");
                }

                // Definir senha e marcar como não sendo mais primeiro acesso
                paciente.SenhaHash = CriptografarSenha(dto.Senha);
                paciente.PrimeiroAcesso = false;
                paciente.DataUltimoLogin = DateTime.Now;

                await _context.SaveChangesAsync();

                var prontuario = paciente.Prontuarios.FirstOrDefault();
                var jaPreenchido = prontuario?.PacientePreencheuAnamnese ?? false;

                var response = new LoginPortalResponseDto
                {
                    Token = GerarTokenTemporario(paciente.Id),
                    PacienteId = paciente.Id,
                    NomePaciente = paciente.Nome,
                    ProntuarioJaPreenchido = jaPreenchido,
                    DataPreenchimento = prontuario?.DataPreenchimentoPaciente,
                    StatusProntuario = prontuario?.Status ?? StatusProntuario.Criado
                };

                _logger.LogInformation($"Paciente {paciente.Nome} completou primeiro acesso e definiu senha");
                return Ok(response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro no primeiro acesso para email {Email}", dto.Email);
                return StatusCode(500, "Erro interno do servidor");
            }
        }

        // Métodos auxiliares para hash de senha (mesmo padrão do AuthController)
        private string CriptografarSenha(string senha)
        {
            using var sha256 = SHA256.Create();
            var hashedBytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(senha + "salt"));
            return Convert.ToBase64String(hashedBytes);
        }
        
        private bool VerificarSenha(string senha, string senhaHash)
        {
            return CriptografarSenha(senha) == senhaHash;
        }

        /// <summary>
        /// Cadastro completo para novos pacientes
        /// </summary>
        [HttpPost("cadastro-completo")]
        public async Task<ActionResult<LoginPortalResponseDto>> CadastroCompleto(CadastroCompletoDto dto)
        {
            try
            {
                // Verificar se já existe paciente com o email
                var pacienteExistente = await _context.Pacientes
                    .FirstOrDefaultAsync(p => p.Email.ToLower() == dto.Email.ToLower());

                if (pacienteExistente != null)
                {
                    return BadRequest("Já existe um cadastro com este email.");
                }

                // Verificar se já existe paciente com o CPF
                var cpfExistente = await _context.Pacientes
                    .FirstOrDefaultAsync(p => p.CPF == dto.CPF);

                if (cpfExistente != null)
                {
                    return BadRequest("Já existe um cadastro com este CPF.");
                }

                // Criar novo paciente
                var novoPaciente = new Paciente
                {
                    Nome = dto.Nome,
                    Email = dto.Email.ToLower(),
                    CPF = dto.CPF,
                    DataNascimento = dto.DataNascimento,
                    Telefone = dto.Telefone,
                    SenhaHash = CriptografarSenha(dto.Senha),
                    PrimeiroAcesso = false,
                    DataUltimoLogin = DateTime.Now,
                    Ativo = true
                };

                _context.Pacientes.Add(novoPaciente);
                await _context.SaveChangesAsync();

                // Criar prontuário inicial
                var prontuario = new Prontuario
                {
                    PacienteId = novoPaciente.Id,
                    Status = StatusProntuario.Criado
                };

                _context.Prontuarios.Add(prontuario);
                await _context.SaveChangesAsync();

                var response = new LoginPortalResponseDto
                {
                    Token = GerarTokenTemporario(novoPaciente.Id),
                    PacienteId = novoPaciente.Id,
                    NomePaciente = novoPaciente.Nome,
                    ProntuarioJaPreenchido = false,
                    DataPreenchimento = null,
                    StatusProntuario = StatusProntuario.Criado
                };

                _logger.LogInformation($"Novo paciente cadastrado: {novoPaciente.Nome} - {novoPaciente.Email}");
                return Ok(response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro no cadastro completo para email {Email}", dto.Email);
                return StatusCode(500, "Erro interno do servidor");
            }
        }

        #endregion

        /// <summary>
        /// Obter dados do próprio paciente (para portal)
        /// </summary>
        [HttpGet("meus-dados")]
        public async Task<ActionResult<Paciente>> ObterMeusDados()
        {
            try
            {
                // Obter ID do paciente do token JWT
                var pacienteIdClaim = User.FindFirst("pacienteId")?.Value;
                if (string.IsNullOrEmpty(pacienteIdClaim) || !int.TryParse(pacienteIdClaim, out int pacienteId))
                {
                    return BadRequest("Token inválido - ID do paciente não encontrado");
                }

                var paciente = await _context.Pacientes
                    .FirstOrDefaultAsync(p => p.Id == pacienteId && p.Ativo);

                if (paciente == null)
                {
                    return NotFound("Paciente não encontrado");
                }

                return Ok(paciente);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro ao obter dados do paciente");
                return StatusCode(500, "Erro interno do servidor");
            }
        }
    }
}