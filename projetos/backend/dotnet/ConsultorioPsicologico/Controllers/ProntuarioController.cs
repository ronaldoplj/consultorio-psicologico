using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ConsultorioPsicologico.Data;
using ConsultorioPsicologico.Models;
using ConsultorioPsicologico.DTOs;
using ConsultorioPsicologico.Middleware;

namespace ConsultorioPsicologico.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ProntuarioController : ControllerBase
    {
        private readonly ConsultorioContext _context;
        
        public ProntuarioController(ConsultorioContext context)
        {
            _context = context;
        }
        
        [HttpGet("paciente/{pacienteId}")]
        [RequirePermissao("PodeVerProntuario")]
        public async Task<ActionResult<Prontuario>> GetProntuarioPaciente(int pacienteId)
        {
            var prontuario = await _context.Prontuarios
                .Include(p => p.Paciente)
                .Include(p => p.Sessoes.OrderByDescending(s => s.DataSessao))
                .Include(p => p.Anexos)
                .FirstOrDefaultAsync(p => p.PacienteId == pacienteId);
                
            if (prontuario == null)
            {
                // Criar prontuário se não existir
                var paciente = await _context.Pacientes.FindAsync(pacienteId);
                if (paciente == null)
                    return NotFound("Paciente não encontrado");
                    
                prontuario = new Prontuario
                {
                    PacienteId = pacienteId,
                    DataCriacao = DateTime.Now
                };
                
                _context.Prontuarios.Add(prontuario);
                await _context.SaveChangesAsync();
                
                // Recarregar com includes
                prontuario = await _context.Prontuarios
                    .Include(p => p.Paciente)
                    .Include(p => p.Sessoes)
                    .Include(p => p.Anexos)
                    .FirstOrDefaultAsync(p => p.Id == prontuario.Id);
            }
                
            return prontuario!;
        }
        
        [HttpPut("{id}/anamnese")]
        [RequirePermissao("PodeEditarProntuario")]
        public async Task<IActionResult> AtualizarAnamnese(int id, AnamneseDto dto)
        {
            var prontuario = await _context.Prontuarios.FindAsync(id);
            
            if (prontuario == null)
                return NotFound();
                
            prontuario.QueixaPrincipal = dto.QueixaPrincipal;
            prontuario.HistoriaDoencaAtual = dto.HistoriaDoencaAtual;
            prontuario.HistoricoFamiliar = dto.HistoricoFamiliar;
            prontuario.HistoricoMedico = dto.HistoricoMedico;
            prontuario.MedicamentosUso = dto.MedicamentosUso;
            prontuario.HistoricoSocial = dto.HistoricoSocial;
            prontuario.ObjetivosTherapia = dto.ObjetivosTherapia;
            
            await _context.SaveChangesAsync();
            
            return NoContent();
        }
        
        [HttpPost("{id}/sessoes")]
        [RequirePermissao("PodeCriarSessao")]
        public async Task<ActionResult<SessaoTerapia>> AdicionarSessao(int id, CriarSessaoDto dto)
        {
            var prontuario = await _context.Prontuarios
                .Include(p => p.Sessoes)
                .FirstOrDefaultAsync(p => p.Id == id);
                
            if (prontuario == null)
                return NotFound();
                
            var numeroSessao = prontuario.Sessoes.Count + 1;
            
            var sessao = new SessaoTerapia
            {
                ProntuarioId = id,
                DataSessao = dto.DataSessao,
                NumeroSessao = numeroSessao,
                ResumoSessao = dto.ResumoSessao,
                ObjetivosSessao = dto.ObjetivosSessao,
                TecnicasUtilizadas = dto.TecnicasUtilizadas,
                ObservacoesPaciente = dto.ObservacoesPaciente,
                PlanoProximaSessao = dto.PlanoProximaSessao,
                AvaliacaoProgresso = dto.AvaliacaoProgresso,
                DataRegistro = DateTime.Now
            };
            
            _context.SessoesTerapia.Add(sessao);
            await _context.SaveChangesAsync();
            
            return CreatedAtAction(nameof(GetSessao), new { id = sessao.Id }, sessao);
        }
        
        [HttpGet("sessoes/{id}")]
        [RequirePermissao("PodeVerProntuario")]
        public async Task<ActionResult<SessaoTerapia>> GetSessao(int id)
        {
            var sessao = await _context.SessoesTerapia
                .Include(s => s.Prontuario)
                    .ThenInclude(p => p.Paciente)
                .FirstOrDefaultAsync(s => s.Id == id);
                
            if (sessao == null)
                return NotFound();
                
            return sessao;
        }
        
        [HttpPut("sessoes/{id}")]
        [RequirePermissao("PodeEditarSessao")]
        public async Task<IActionResult> AtualizarSessao(int id, AtualizarSessaoDto dto)
        {
            var sessao = await _context.SessoesTerapia.FindAsync(id);
            
            if (sessao == null)
                return NotFound();
                
            sessao.ResumoSessao = dto.ResumoSessao;
            sessao.ObjetivosSessao = dto.ObjetivosSessao;
            sessao.TecnicasUtilizadas = dto.TecnicasUtilizadas;
            sessao.ObservacoesPaciente = dto.ObservacoesPaciente;
            sessao.PlanoProximaSessao = dto.PlanoProximaSessao;
            sessao.AvaliacaoProgresso = dto.AvaliacaoProgresso;
            
            await _context.SaveChangesAsync();
            
            return NoContent();
        }
        
        [HttpGet("{id}/historico")]
        [RequirePermissao("PodeVerProntuario")]
        public async Task<ActionResult<HistoricoTratamentoDto>> GetHistoricoTratamento(int id)
        {
            var prontuario = await _context.Prontuarios
                .Include(p => p.Paciente)
                .Include(p => p.Sessoes.OrderBy(s => s.DataSessao))
                .Include(p => p.Anexos)
                .FirstOrDefaultAsync(p => p.Id == id);
                
            if (prontuario == null)
                return NotFound();
                
            var agendamentos = await _context.Agendamentos
                .Where(a => a.PacienteId == prontuario.PacienteId)
                .OrderBy(a => a.DataHora)
                .ToListAsync();
                
            var historico = new HistoricoTratamentoDto
            {
                Paciente = prontuario.Paciente.Nome,
                DataInicio = prontuario.DataCriacao,
                TotalSessoes = prontuario.Sessoes.Count,
                UltimaSessao = prontuario.Sessoes.LastOrDefault()?.DataSessao,
                ProximaSessao = agendamentos
                    .Where(a => a.DataHora > DateTime.Now && a.Status == StatusAgendamento.Agendado)
                    .FirstOrDefault()?.DataHora,
                QueixaPrincipal = prontuario.QueixaPrincipal,
                ObjetivosTherapia = prontuario.ObjetivosTherapia,
                Sessoes = prontuario.Sessoes.Select(s => new ResumoSessaoDto
                {
                    Id = s.Id,
                    NumeroSessao = s.NumeroSessao,
                    DataSessao = s.DataSessao,
                    ResumoSessao = s.ResumoSessao,
                    AvaliacaoProgresso = s.AvaliacaoProgresso
                }).ToList(),
                TotalAnexos = prontuario.Anexos.Count,
                TotalFaltas = agendamentos.Count(a => a.Status == StatusAgendamento.Faltou),
                TotalRemarcacoes = agendamentos.Sum(a => a.NumeroTentativasRemarcacao)
            };
            
            return historico;
        }
        
        [HttpPost("{id}/anexos")]
        [RequirePermissao("PodeEditarProntuario")]
        public async Task<ActionResult<AnexoProntuario>> AdicionarAnexo(int id, [FromForm] AdicionarAnexoDto dto)
        {
            var prontuario = await _context.Prontuarios.FindAsync(id);
            if (prontuario == null)
                return NotFound();
                
            if (dto.Arquivo == null || dto.Arquivo.Length == 0)
                return BadRequest("Arquivo não fornecido");
                
            // Validações de segurança
            var extensoesPermitidas = new[] { ".pdf", ".jpg", ".jpeg", ".png", ".docx", ".doc", ".txt" };
            var extensao = Path.GetExtension(dto.Arquivo.FileName).ToLowerInvariant();
            
            if (!extensoesPermitidas.Contains(extensao))
                return BadRequest("Tipo de arquivo não permitido");
                
            if (dto.Arquivo.Length > 10 * 1024 * 1024) // 10MB
                return BadRequest("Arquivo muito grande (máximo 10MB)");
                
            // Salvar arquivo
            var uploadsPath = Path.Combine("uploads", "prontuarios", id.ToString());
            Directory.CreateDirectory(uploadsPath);
            
            var nomeArquivo = $"{Guid.NewGuid()}{extensao}";
            var caminhoCompleto = Path.Combine(uploadsPath, nomeArquivo);
            
            using (var stream = new FileStream(caminhoCompleto, FileMode.Create))
            {
                await dto.Arquivo.CopyToAsync(stream);
            }
            
            var anexo = new AnexoProntuario
            {
                ProntuarioId = id,
                NomeArquivo = dto.Arquivo.FileName,
                CaminhoArquivo = caminhoCompleto,
                TipoArquivo = dto.Arquivo.ContentType,
                TamanhoArquivo = dto.Arquivo.Length,
                Descricao = dto.Descricao,
                Tipo = dto.Tipo,
                DataUpload = DateTime.Now
            };
            
            _context.AnexosProntuario.Add(anexo);
            await _context.SaveChangesAsync();
            
            return CreatedAtAction(nameof(GetAnexo), new { id = anexo.Id }, anexo);
        }
        
        [HttpGet("anexos/{id}")]
        [RequirePermissao("PodeVerProntuario")]
        public async Task<ActionResult<AnexoProntuario>> GetAnexo(int id)
        {
            var anexo = await _context.AnexosProntuario.FindAsync(id);
            if (anexo == null)
                return NotFound();
                
            return anexo;
        }
        
        [HttpGet("anexos/{id}/download")]
        [RequirePermissao("PodeVerProntuario")]
        public async Task<IActionResult> DownloadAnexo(int id)
        {
            var anexo = await _context.AnexosProntuario.FindAsync(id);
            if (anexo == null)
                return NotFound();
                
            if (!System.IO.File.Exists(anexo.CaminhoArquivo))
                return NotFound("Arquivo não encontrado no sistema");
                
            var bytes = await System.IO.File.ReadAllBytesAsync(anexo.CaminhoArquivo);
            return File(bytes, anexo.TipoArquivo, anexo.NomeArquivo);
        }
        
        [HttpDelete("anexos/{id}")]
        [RequirePermissao("PodeEditarProntuario")]
        public async Task<IActionResult> RemoverAnexo(int id)
        {
            var anexo = await _context.AnexosProntuario.FindAsync(id);
            if (anexo == null)
                return NotFound();
                
            // Remover arquivo físico
            if (System.IO.File.Exists(anexo.CaminhoArquivo))
            {
                System.IO.File.Delete(anexo.CaminhoArquivo);
            }
            
            _context.AnexosProntuario.Remove(anexo);
            await _context.SaveChangesAsync();
            
            return NoContent();
        }
    }
}