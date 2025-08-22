# 🧠 Sistema de Consultório Psicológico - DEMO

## 📋 Visão Geral

Sistema especializado para gerenciamento de consultórios psicológicos, desenvolvido para **Dr. Clayton**. Esta versão demo apresenta todas as funcionalidades essenciais para o atendimento psicológico moderno.

## ✨ Funcionalidades Principais

### 📅 **Agenda Especializada**
- ✅ Sessões recorrentes (semanais/quinzenais/mensais)
- ✅ Bloqueio automático de horários ocupados
- ✅ Visualização de horários disponíveis
- ✅ Controle inteligente de conflitos

### 🔔 **Sistema de Lembretes**
- ✅ Lembretes personalizados por paciente
- ✅ Configuração de antecedência (12h, 24h, 48h)
- ✅ Envio automático via SMS/Email/WhatsApp
- ✅ Controle de status de entrega

### 📊 **Controle de Faltas e Remarcações**
- ✅ Histórico completo de remarcações
- ✅ Contador de tentativas por paciente
- ✅ Relatório de faltas mensal
- ✅ Motivos de remarcação documentados

### 📋 **Prontuário Psicológico Digital**
- ✅ Anamnese digital específica para psicologia
- ✅ Campos especializados (queixa principal, histórico familiar, objetivos terapêuticos)
- ✅ Evolução de sessões organizada cronologicamente
- ✅ Registro detalhado de cada sessão

### 📎 **Anexos Seguros**
- ✅ Upload de testes psicológicos
- ✅ Armazenamento de avaliações e laudos
- ✅ Controle de acesso e segurança
- ✅ Organização por tipo de documento

### 📈 **Histórico Completo do Tratamento**
- ✅ Timeline das sessões
- ✅ Progresso do paciente
- ✅ Estatísticas de comparecimento
- ✅ Relatórios personalizados

## 🚀 Como Executar a Demo

### Pré-requisitos
- .NET 8.0 ou superior
- Visual Studio Code ou Visual Studio

### Passos para Execução

1. **Clone o repositório**
```bash
git clone [seu-repositorio]
cd ConsultorioPsicologico
```

2. **Execute a aplicação**
```bash
dotnet run
```

3. **Acesse a documentação da API**
```
https://localhost:7000/swagger
```

## 📊 Dashboard e Relatórios

O sistema inclui um dashboard completo com:
- Total de pacientes ativos
- Consultas do dia/semana/mês
- Próximas consultas
- Estatísticas de faltas e remarcações
- Pacientes mais frequentes
- Horários mais procurados

## 👥 Dados de Demonstração

A demo inclui dados pré-configurados:

**Dr. Clayton**
- CRP: 06/123456
- Especialidades: TCC, Terapia de Casal, Transtornos de Ansiedade
- Horário: 08:00 às 18:00

**Pacientes de Exemplo:**
- **Maria Silva** - Caso de ansiedade no trabalho
- **João Santos** - Dificuldades de relacionamento
- **Ana Costa** - Processo de divórcio

## 🔧 Endpoints Principais da API

### Agendamentos
- `GET /api/agendamento` - Lista agendamentos
- `POST /api/agendamento` - Criar agendamento (com suporte a recorrência)
- `PUT /api/agendamento/{id}/remarcar` - Remarcar consulta
- `GET /api/agendamento/horarios-disponiveis` - Horários livres

### Prontuários
- `GET /api/prontuario/paciente/{id}` - Prontuário completo
- `PUT /api/prontuario/{id}/anamnese` - Atualizar anamnese
- `POST /api/prontuario/{id}/sessoes` - Registrar nova sessão
- `POST /api/prontuario/{id}/anexos` - Upload de documentos

### Pacientes
- `GET /api/paciente` - Listar pacientes
- `POST /api/paciente` - Cadastrar paciente
- `GET /api/paciente/{id}/agendamentos` - Histórico de consultas

### Dashboard
- `GET /api/dashboard` - Estatísticas gerais
- `GET /api/dashboard/consultas-por-periodo` - Relatório por período

## 🔒 Recursos de Segurança

- Validação de tipos de arquivo permitidos
- Armazenamento seguro de documentos
- Controle de acesso aos prontuários
- Validação de dados de entrada
- Soft delete para preservar histórico

## 📱 Funcionalidades Futuras

- [ ] Interface web responsiva
- [ ] App mobile para pacientes
- [ ] Integração com pagamento
- [ ] Relatórios em PDF
- [ ] Backup automático
- [ ] Notificações push

## 💡 Diferenciais do Sistema

1. **Especializado em Psicologia**: Campos e fluxos específicos para atendimento psicológico
2. **Inteligência na Agenda**: Bloqueio automático e gestão de recorrência
3. **Prontuário Completo**: Anamnese digital e evolução detalhada
4. **Segurança de Dados**: Conformidade com LGPD e sigilo profissional
5. **Relatórios Inteligentes**: Dashboard com insights valiosos

## 📞 Contato para Demonstração

Para agendar uma demonstração personalizada ou discutir customizações específicas para seu consultório, entre em contato:

**Email**: demo@consultoriopsicologico.com
**WhatsApp**: (11) 99999-9999

---

> **Nota**: Esta é uma versão de demonstração. O sistema final incluirá todas as funcionalidades acordadas e integrações específicas para o consultório do Dr. Clayton.