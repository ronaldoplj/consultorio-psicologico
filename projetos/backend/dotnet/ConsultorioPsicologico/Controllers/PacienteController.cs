using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ConsultorioPsicologico.Data;
using ConsultorioPsicologico.Models;
using ConsultorioPsicologico.Middleware;

namespace ConsultorioPsicologico.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class PacienteController : ControllerBase
    {
        private readonly ConsultorioContext _context;
        
        public PacienteController(ConsultorioContext context)
        {
            _context = context;
        }
        
        [HttpGet]
        [RequirePermissao("PodeVerPacientes")]
        public async Task<ActionResult<IEnumerable<Paciente>>> GetPacientes([FromQuery] string? busca = null)
        {
            var query = _context.Pacientes.AsQueryable();
            
            if (!string.IsNullOrEmpty(busca))
            {
                query = query.Where(p => p.Nome.Contains(busca) || 
                                        p.Email.Contains(busca) ||
                                        p.CPF.Contains(busca));
            }
            
            return await query
                .Where(p => p.Ativo)
                .OrderBy(p => p.Nome)
                .ToListAsync();
        }
        
        [HttpGet("{id}")]
        [RequirePermissao("PodeVerPacientes")]
        public async Task<ActionResult<Paciente>> GetPaciente(int id)
        {
            var paciente = await _context.Pacientes.FindAsync(id);
            
            if (paciente == null || !paciente.Ativo)
                return NotFound();
                
            return paciente;
        }
        
        [HttpPost]
        [RequirePermissao("PodeCadastrarPaciente")]
        public async Task<ActionResult<Paciente>> PostPaciente(Paciente paciente)
        {
            // Verificar se CPF já existe
            if (!string.IsNullOrEmpty(paciente.CPF))
            {
                var cpfExistente = await _context.Pacientes
                    .AnyAsync(p => p.CPF == paciente.CPF && p.Ativo);
                    
                if (cpfExistente)
                    return BadRequest("CPF já cadastrado");
            }
            
            // Verificar se email já existe
            var emailExistente = await _context.Pacientes
                .AnyAsync(p => p.Email == paciente.Email && p.Ativo);
                
            if (emailExistente)
                return BadRequest("Email já cadastrado");
            
            paciente.DataCadastro = DateTime.Now;
            paciente.Ativo = true;
            
            _context.Pacientes.Add(paciente);
            await _context.SaveChangesAsync();
            
            return CreatedAtAction(nameof(GetPaciente), new { id = paciente.Id }, paciente);
        }
        
        [HttpPut("{id}")]
        [RequirePermissao("PodeEditarPaciente")]
        public async Task<IActionResult> PutPaciente(int id, Paciente paciente)
        {
            if (id != paciente.Id)
                return BadRequest();
                
            var pacienteExistente = await _context.Pacientes.FindAsync(id);
            if (pacienteExistente == null || !pacienteExistente.Ativo)
                return NotFound();
            
            // Verificar duplicidade de CPF (exceto próprio registro)
            if (!string.IsNullOrEmpty(paciente.CPF))
            {
                var cpfDuplicado = await _context.Pacientes
                    .AnyAsync(p => p.CPF == paciente.CPF && p.Id != id && p.Ativo);
                    
                if (cpfDuplicado)
                    return BadRequest("CPF já cadastrado para outro paciente");
            }
            
            // Verificar duplicidade de email (exceto próprio registro)
            var emailDuplicado = await _context.Pacientes
                .AnyAsync(p => p.Email == paciente.Email && p.Id != id && p.Ativo);
                
            if (emailDuplicado)
                return BadRequest("Email já cadastrado para outro paciente");
            
            // Atualizar campos
            pacienteExistente.Nome = paciente.Nome;
            pacienteExistente.Email = paciente.Email;
            pacienteExistente.Telefone = paciente.Telefone;
            pacienteExistente.DataNascimento = paciente.DataNascimento;
            pacienteExistente.CPF = paciente.CPF;
            pacienteExistente.Endereco = paciente.Endereco;
            pacienteExistente.Profissao = paciente.Profissao;
            pacienteExistente.EstadoCivil = paciente.EstadoCivil;
            pacienteExistente.ReceberLembretes = paciente.ReceberLembretes;
            pacienteExistente.HorasAntecedenciaLembrete = paciente.HorasAntecedenciaLembrete;
            
            await _context.SaveChangesAsync();
            
            return NoContent();
        }
        
        [HttpDelete("{id}")]
        [RequirePermissao("PodeEditarPaciente")]
        public async Task<IActionResult> DeletePaciente(int id)
        {
            var paciente = await _context.Pacientes.FindAsync(id);
            if (paciente == null)
                return NotFound();
            
            // Soft delete
            paciente.Ativo = false;
            await _context.SaveChangesAsync();
            
            return NoContent();
        }
        
        [HttpGet("{id}/agendamentos")]
        [RequirePermissao("PodeVerAgenda")]
        public async Task<ActionResult<IEnumerable<Agendamento>>> GetAgendamentosPaciente(int id)
        {
            var agendamentos = await _context.Agendamentos
                .Where(a => a.PacienteId == id)
                .OrderByDescending(a => a.DataHora)
                .ToListAsync();
                
            return agendamentos;
        }
    }
}