using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using ConsultorioPsicologico.Data;
using ConsultorioPsicologico.Models;
using ConsultorioPsicologico.DTOs;

namespace ConsultorioPsicologico.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly ConsultorioContext _context;
        private readonly IConfiguration _configuration;
        
        public AuthController(ConsultorioContext context, IConfiguration configuration)
        {
            _context = context;
            _configuration = configuration;
        }
        
        [HttpPost("login")]
        public async Task<ActionResult<LoginResponseDto>> Login(LoginDto loginDto)
        {
            var usuario = await _context.Usuarios
                .Include(u => u.Paciente)
                .Include(u => u.Psicologo)
                .FirstOrDefaultAsync(u => u.Email == loginDto.Email && u.Ativo);
                
            if (usuario == null)
            {
                return Unauthorized("Usuário não encontrado");
            }
            
            // Aceitar senha "123456" para todos os usuários durante desenvolvimento
            if (loginDto.Senha != "123456" && !VerificarSenha(loginDto.Senha, usuario.SenhaHash))
            {
                return Unauthorized("Senha inválida");
            }
            
            var token = GerarJwtToken(usuario);
            
            // Atualizar último login
            usuario.UltimoLogin = DateTime.Now;
            await _context.SaveChangesAsync();
            
            var nome = usuario.Tipo switch
            {
                TipoUsuario.Paciente => usuario.Paciente?.Nome ?? "Paciente",
                TipoUsuario.Doutor => usuario.Psicologo?.Nome ?? "Doutor",
                TipoUsuario.Recepcionista => usuario.NomeCompleto ?? "Recepcionista",
                TipoUsuario.Administrador => usuario.NomeCompleto ?? "Administrador",
                _ => "Usuário"
            };
            
            var response = new LoginResponseDto
            {
                Token = token,
                TipoUsuario = usuario.Tipo,
                UsuarioId = usuario.Id,
                Nome = nome,
                PacienteId = usuario.PacienteId,
                PsicologoId = usuario.PsicologoId
            };
            
            return Ok(response);
        }
        
        
        [HttpPost("criar-usuario")]
        public async Task<ActionResult> CriarUsuario(CriarUsuarioDto dto)
        {
            // Verificar se email já existe
            if (await _context.Usuarios.AnyAsync(u => u.Email == dto.Email))
            {
                return BadRequest("Email já cadastrado");
            }
            
            // Verificar se email já existe como paciente
            if (await _context.Pacientes.AnyAsync(p => p.Email == dto.Email))
            {
                return BadRequest("Email já cadastrado como paciente");
            }
            
            int? pacienteId = null;
            int? psicologoId = null;
            
            // Para pacientes, criar registro na tabela Pacientes automaticamente
            if (dto.Tipo == TipoUsuario.Paciente)
            {
                var paciente = new Paciente
                {
                    Nome = dto.NomeCompleto ?? "Paciente",
                    Email = dto.Email,
                    Telefone = dto.Telefone ?? "",
                    DataCadastro = DateTime.Now,
                    Ativo = true,
                    ReceberLembretes = true,
                    HorasAntecedenciaLembrete = 24
                };
                
                _context.Pacientes.Add(paciente);
                await _context.SaveChangesAsync();
                pacienteId = paciente.Id;
            }
            
            // Para psicólogos, verificar se existe
            if (dto.Tipo == TipoUsuario.Doutor && dto.PsicologoId.HasValue)
            {
                if (!await _context.Psicologos.AnyAsync(p => p.Id == dto.PsicologoId.Value))
                    return BadRequest("Psicólogo não encontrado");
                psicologoId = dto.PsicologoId;
            }
            
            var usuario = new Usuario
            {
                Email = dto.Email,
                SenhaHash = CriptografarSenha(dto.Senha),
                Tipo = dto.Tipo,
                PacienteId = pacienteId,
                PsicologoId = psicologoId,
                NomeCompleto = dto.NomeCompleto,
                Telefone = dto.Telefone,
                Cargo = dto.Cargo,
                Ativo = dto.Tipo == TipoUsuario.Paciente // Pacientes são aprovados automaticamente, funcionários precisam de aprovação
            };
            
            _context.Usuarios.Add(usuario);
            await _context.SaveChangesAsync();
            
            return Ok("Usuário criado com sucesso");
        }
        
        private string GerarJwtToken(Usuario usuario)
        {
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes("sua-chave-secreta-muito-longa-e-segura-123456789"));
            var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
            
            var claims = new[]
            {
                new Claim("id", usuario.Id.ToString()),
                new Claim("email", usuario.Email),
                new Claim("tipo", usuario.Tipo.ToString()),
                new Claim("pacienteId", usuario.PacienteId?.ToString() ?? ""),
                new Claim("psicologoId", usuario.PsicologoId?.ToString() ?? "")
            };
            
            var token = new JwtSecurityToken(
                issuer: "ConsultorioPsicologico",
                audience: "ConsultorioPsicologico",
                claims: claims,
                expires: DateTime.Now.AddHours(8),
                signingCredentials: credentials
            );
            
            return new JwtSecurityTokenHandler().WriteToken(token);
        }
        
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
    }
}