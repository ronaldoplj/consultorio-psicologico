using Microsoft.EntityFrameworkCore;
using ConsultorioPsicologico.Models;
using ConsultorioPsicologico.Services;

namespace ConsultorioPsicologico.Data
{
    public class ConsultorioContext : DbContext
    {
        public ConsultorioContext(DbContextOptions<ConsultorioContext> options) : base(options)
        {
        }
        
        public DbSet<Psicologo> Psicologos { get; set; }
        public DbSet<Paciente> Pacientes { get; set; }
        public DbSet<Agendamento> Agendamentos { get; set; }
        public DbSet<Prontuario> Prontuarios { get; set; }
        public DbSet<SessaoTerapia> SessoesTerapia { get; set; }
        public DbSet<AnexoProntuario> AnexosProntuario { get; set; }
        public DbSet<BloqueioHorario> BloqueiosHorario { get; set; }
        public DbSet<Lembrete> Lembretes { get; set; }
        public DbSet<Usuario> Usuarios { get; set; }
        public DbSet<Permissao> Permissoes { get; set; }
        
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // Configurações do Paciente
            modelBuilder.Entity<Paciente>(entity =>
            {
                entity.HasKey(p => p.Id);
                entity.Property(p => p.Nome).IsRequired().HasMaxLength(200);
                entity.Property(p => p.Email).IsRequired().HasMaxLength(150);
                entity.Property(p => p.CPF).HasMaxLength(11);
                entity.Property(p => p.Telefone).HasMaxLength(15);
            });
            
            // Configurações do Agendamento
            modelBuilder.Entity<Agendamento>(entity =>
            {
                entity.HasKey(a => a.Id);
                entity.HasOne(a => a.Paciente)
                      .WithMany(p => p.Agendamentos)
                      .HasForeignKey(a => a.PacienteId);
                      
                entity.HasOne(a => a.AgendamentoPai)
                      .WithMany()
                      .HasForeignKey(a => a.AgendamentoPaiId);
            });
            
            // Configurações do Prontuário
            modelBuilder.Entity<Prontuario>(entity =>
            {
                entity.HasKey(p => p.Id);
                entity.HasOne(p => p.Paciente)
                      .WithMany(pac => pac.Prontuarios)
                      .HasForeignKey(p => p.PacienteId);
            });
            
            // Configurações da Sessão de Terapia
            modelBuilder.Entity<SessaoTerapia>(entity =>
            {
                entity.HasKey(s => s.Id);
                entity.HasOne(s => s.Prontuario)
                      .WithMany(p => p.Sessoes)
                      .HasForeignKey(s => s.ProntuarioId);
            });
            
            // Configurações do Anexo do Prontuário
            modelBuilder.Entity<AnexoProntuario>(entity =>
            {
                entity.HasKey(a => a.Id);
                entity.HasOne(a => a.Prontuario)
                      .WithMany(p => p.Anexos)
                      .HasForeignKey(a => a.ProntuarioId);
                entity.Property(a => a.NomeArquivo).IsRequired().HasMaxLength(255);
                entity.Property(a => a.CaminhoArquivo).IsRequired().HasMaxLength(500);
            });
            
            // Configurações do Psicólogo
            modelBuilder.Entity<Psicologo>(entity =>
            {
                entity.HasKey(p => p.Id);
                entity.Property(p => p.Nome).IsRequired().HasMaxLength(200);
                entity.Property(p => p.CRP).IsRequired().HasMaxLength(20);
                entity.Property(p => p.Email).IsRequired().HasMaxLength(150);
            });
            
            // Configurações do Bloqueio de Horário
            modelBuilder.Entity<BloqueioHorario>(entity =>
            {
                entity.HasKey(b => b.Id);
                entity.Property(b => b.Motivo).IsRequired().HasMaxLength(500);
            });
            
            // Configurações do Lembrete
            modelBuilder.Entity<Lembrete>(entity =>
            {
                entity.HasKey(l => l.Id);
                entity.HasOne(l => l.Agendamento)
                      .WithMany()
                      .HasForeignKey(l => l.AgendamentoId);
                entity.HasOne(l => l.Paciente)
                      .WithMany()
                      .HasForeignKey(l => l.PacienteId);
                entity.Property(l => l.Titulo).IsRequired().HasMaxLength(200);
                entity.Property(l => l.Mensagem).IsRequired().HasMaxLength(1000);
            });
            
            // Configurações do Usuário
            modelBuilder.Entity<Usuario>(entity =>
            {
                entity.HasKey(u => u.Id);
                entity.Property(u => u.Email).IsRequired().HasMaxLength(150);
                entity.HasIndex(u => u.Email).IsUnique();
                entity.Property(u => u.SenhaHash).IsRequired();
                
                entity.HasOne(u => u.Paciente)
                      .WithMany()
                      .HasForeignKey(u => u.PacienteId);
                      
                entity.HasOne(u => u.Psicologo)
                      .WithMany()
                      .HasForeignKey(u => u.PsicologoId);
            });
            
            // Configurações de Permissão
            modelBuilder.Entity<Permissao>(entity =>
            {
                entity.HasKey(p => p.Id);
                entity.HasIndex(p => p.TipoUsuario).IsUnique();
            });
        }
    }
}