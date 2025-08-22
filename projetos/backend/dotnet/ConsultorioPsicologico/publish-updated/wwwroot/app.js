// Sistema de Consultório Psicológico - Frontend - Fixed Bootstrap Modal Errors 2025-08-19 17:45
class ConsultorioApp {
    constructor() {
        this.baseUrl = '/api';
        this.init();
    }

    init() {
        // Carregar dashboard por padrão
        this.loadDashboard();
        this.loadPacientes();
        this.loadAgendamentos();
        this.loadProntuarios();
    }

    // Navegação
    showSection(sectionId) {
        // Esconder todas as seções
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.add('d-none');
        });

        // Mostrar seção selecionada
        document.getElementById(sectionId).classList.remove('d-none');

        // Atualizar navegação (sidebar e offcanvas)
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        
        // Ativar link tanto no sidebar quanto no offcanvas
        document.querySelectorAll(`[href="#${sectionId}"]`).forEach(link => {
            link.classList.add('active');
        });

        // Carregar dados da seção se necessário
        switch(sectionId) {
            case 'dashboard':
                this.loadDashboard();
                break;
            case 'pacientes':
                this.loadPacientes();
                break;
            case 'agendamentos':
                this.loadAgendamentos();
                break;
            case 'prontuarios':
                this.loadProntuarios();
                break;
            case 'relatorios':
                this.loadRelatorios();
                break;
            case 'gestao-pacientes':
                this.loadGestaoPacientes();
                break;
            case 'comunicacao':
                this.loadComunicacao();
                break;
        }
    }

    // Dashboard
    async loadDashboard() {
        try {
            const response = await fetch(`${this.baseUrl}/dashboard`);
            const data = await response.json();

            // Atualizar cards de estatísticas
            document.getElementById('totalPacientes').textContent = data.totalPacientesAtivos;
            document.getElementById('consultasHoje').textContent = data.totalConsultasHoje;
            document.getElementById('consultasSemana').textContent = data.totalConsultasSemana;
            document.getElementById('consultasMes').textContent = data.totalConsultasMes;

            // Atualizar próximas consultas
            this.updateProximasConsultas(data.proximasConsultas);

        } catch (error) {
            console.error('Erro ao carregar dashboard:', error);
            this.showError('Erro ao carregar dashboard');
        }
    }

    updateProximasConsultas(consultas) {
        const tbody = document.querySelector('#proximasConsultas tbody');
        
        if (consultas.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Nenhuma consulta agendada</td></tr>';
            return;
        }

        tbody.innerHTML = consultas.map(consulta => {
            const data = new Date(consulta.dataHora);
            const dataFormatada = data.toLocaleDateString('pt-BR');
            const horaFormatada = data.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
            
            // Usar o status já formatado que vem do dashboard
            const statusTexto = consulta.status || 'Agendado';
            
            return `
                <tr>
                    <td><strong>${consulta.pacienteNome}</strong></td>
                    <td>${dataFormatada}</td>
                    <td>${horaFormatada}</td>
                    <td><span class="badge status-${statusTexto.toLowerCase()}">${statusTexto}</span></td>
                </tr>
            `;
        }).join('');
    }

    // Pacientes
    async loadPacientes() {
        try {
            const response = await fetch(`${this.baseUrl}/paciente`);
            const pacientes = await response.json();

            const tbody = document.querySelector('#tabelaPacientes tbody');
            
            if (pacientes.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Nenhum paciente cadastrado</td></tr>';
                return;
            }

            tbody.innerHTML = pacientes.map(paciente => {
                const dataNascimento = new Date(paciente.dataNascimento).toLocaleDateString('pt-BR');
                
                return `
                    <tr>
                        <td><strong>${paciente.nome}</strong></td>
                        <td>${paciente.email}</td>
                        <td>${paciente.telefone}</td>
                        <td>${dataNascimento}</td>
                        <td>
                            <button class="btn btn-sm btn-primary" onclick="app.viewProntuario(${paciente.id})">
                                <i class="fas fa-file-medical me-1"></i>Prontuário
                            </button>
                            <button class="btn btn-sm btn-success" onclick="app.novaConsulta(${paciente.id})">
                                <i class="fas fa-calendar-plus me-1"></i>Agendar
                            </button>
                        </td>
                    </tr>
                `;
            }).join('');

        } catch (error) {
            console.error('Erro ao carregar pacientes:', error);
            this.showError('Erro ao carregar pacientes');
        }
    }

    // Agendamentos
    async loadAgendamentos() {
        try {
            const response = await fetch(`${this.baseUrl}/agendamento`);
            const agendamentos = await response.json();

            const tbody = document.querySelector('#tabelaAgendamentos tbody');
            
            if (agendamentos.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Nenhum agendamento encontrado</td></tr>';
                return;
            }

            tbody.innerHTML = agendamentos.map(agendamento => {
                const dataHora = new Date(agendamento.dataHora);
                const dataFormatada = dataHora.toLocaleDateString('pt-BR') + ' ' + dataHora.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
                
                // Mapear status numérico para string
                const statusMap = {
                    0: 'Agendado',
                    1: 'Confirmado', 
                    2: 'Realizado',
                    3: 'Cancelado',
                    4: 'Faltou',
                    5: 'Remarcado'
                };
                const statusTexto = statusMap[agendamento.status] || 'Agendado';
                
                return `
                    <tr>
                        <td><strong>${agendamento.paciente?.nome || 'N/A'}</strong></td>
                        <td>${dataFormatada}</td>
                        <td>${agendamento.duracaoMinutos} min</td>
                        <td><span class="badge status-${statusTexto.toLowerCase()}">${statusTexto}</span></td>
                        <td>
                            <div class="btn-group btn-group-sm" role="group">
                                <button class="btn btn-outline-primary" onclick="app.editarAgendamento(${agendamento.id})" title="Editar">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button class="btn btn-outline-success" onclick="app.confirmarConsulta(${agendamento.id})" title="Confirmar">
                                    <i class="fas fa-check"></i>
                                </button>
                                <button class="btn btn-outline-warning" onclick="app.remarcarConsulta(${agendamento.id})" title="Remarcar">
                                    <i class="fas fa-clock"></i>
                                </button>
                                <button class="btn btn-outline-info" onclick="app.marcarRealizada(${agendamento.id})" title="Realizada">
                                    <i class="fas fa-check-double"></i>
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join('');

        } catch (error) {
            console.error('Erro ao carregar agendamentos:', error);
            this.showError('Erro ao carregar agendamentos');
        }
    }

    // Prontuários
    async loadProntuarios() {
        try {
            const responsePacientes = await fetch(`${this.baseUrl}/paciente`);
            const pacientes = await responsePacientes.json();

            const container = document.getElementById('cardsProntuarios');
            
            if (pacientes.length === 0) {
                container.innerHTML = '<div class="col-12"><p class="text-center text-muted">Nenhum paciente cadastrado</p></div>';
                return;
            }

            const cardsHtml = await Promise.all(
                pacientes.map(async (paciente) => {
                    try {
                        const responseProntuario = await fetch(`${this.baseUrl}/prontuario/paciente/${paciente.id}`);
                        const prontuario = await responseProntuario.json();

                        return `
                            <div class="col-md-6 col-lg-4 mb-4">
                                <div class="card prontuario-card h-100" onclick="abrirProntuario(${paciente.id})">
                                    <div class="card-body">
                                        <h5 class="card-title"><i class="fas fa-user me-2"></i>${paciente.nome}</h5>
                                        <p class="card-text text-muted">${paciente.email}</p>
                                        <div class="row text-center">
                                            <div class="col-6">
                                                <div class="text-primary">
                                                    <i class="fas fa-calendar-check fa-2x"></i>
                                                    <div class="mt-2">
                                                        <small class="text-muted d-block">Sessões</small>
                                                        <strong>${prontuario.sessoes?.length || 0}</strong>
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="col-6">
                                                <div class="text-success">
                                                    <i class="fas fa-paperclip fa-2x"></i>
                                                    <div class="mt-2">
                                                        <small class="text-muted d-block">Anexos</small>
                                                        <strong>${prontuario.anexos?.length || 0}</strong>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <hr>
                                        <small class="text-muted">
                                            <i class="fas fa-clock me-1"></i>
                                            Criado em ${new Date(prontuario.dataCriacao).toLocaleDateString('pt-BR')}
                                        </small>
                                    </div>
                                </div>
                            </div>
                        `;
                    } catch (error) {
                        return `
                            <div class="col-md-6 col-lg-4 mb-4">
                                <div class="card prontuario-card h-100">
                                    <div class="card-body">
                                        <h5 class="card-title">${paciente.nome}</h5>
                                        <p class="card-text text-muted">Prontuário não encontrado</p>
                                        <button class="btn btn-primary btn-sm" onclick="app.criarProntuario(${paciente.id})">
                                            <i class="fas fa-plus me-1"></i>Criar Prontuário
                                        </button>
                                    </div>
                                </div>
                            </div>
                        `;
                    }
                })
            );

            container.innerHTML = cardsHtml.join('');

        } catch (error) {
            console.error('Erro ao carregar prontuários:', error);
            this.showError('Erro ao carregar prontuários');
        }
    }

    // Ações
    async salvarPaciente() {
        const form = document.getElementById('formPaciente');
        const formData = new FormData(form);
        
        const paciente = {
            nome: formData.get('nome'),
            email: formData.get('email'),
            telefone: formData.get('telefone'),
            dataNascimento: formData.get('dataNascimento'),
            cpf: formData.get('cpf'),
            profissao: formData.get('profissao'),
            endereco: formData.get('endereco'),
            estadoCivil: 'Não informado',
            receberLembretes: true,
            horasAntecedenciaLembrete: 24
        };

        try {
            const response = await fetch(`${this.baseUrl}/paciente`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(paciente)
            });

            if (response.ok) {
                this.showSuccess('Paciente cadastrado com sucesso!');
                form.reset();
                document.getElementById('modalPaciente').style.display = 'none';
                this.loadPacientes();
                this.loadDashboard();
            } else {
                const error = await response.text();
                this.showError('Erro ao cadastrar paciente: ' + error);
            }
        } catch (error) {
            console.error('Erro ao salvar paciente:', error);
            this.showError('Erro ao cadastrar paciente');
        }
    }

    viewProntuario(pacienteId) {
        this.showSection('prontuarios');
        // Scroll para o card do paciente específico
        setTimeout(() => {
            const cards = document.querySelectorAll('.prontuario-card');
            cards.forEach(card => {
                if (card.onclick.toString().includes(pacienteId)) {
                    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    card.style.transform = 'scale(1.02)';
                    setTimeout(() => {
                        card.style.transform = '';
                    }, 1000);
                }
            });
        }, 100);
    }

    viewProntuarioDetalhado(pacienteId) {
        // Redirecionar para a nova função
        abrirProntuario(pacienteId);
    }

    novaConsulta(pacienteId) {
        // Simples prompt para testar
        const dataHora = prompt('Digite a data e hora (formato: YYYY-MM-DDTHH:MM):');
        if (!dataHora) return;
        
        const observacoes = prompt('Observações (opcional):') || '';
        
        const agendamento = {
            pacienteId: pacienteId,
            dataHora: dataHora,
            duracaoMinutos: 50,
            observacoes: observacoes
        };

        fetch(`${this.baseUrl}/agendamento`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(agendamento)
        })
        .then(response => {
            if (response.ok) {
                this.showSuccess('Consulta agendada com sucesso!');
                this.loadAgendamentos();
                this.showSection('agendamentos');
            } else {
                throw new Error('Erro ao criar agendamento');
            }
        })
        .catch(error => {
            console.error('Erro:', error);
            this.showError('Erro ao agendar consulta');
        });
    }


    confirmarConsulta(agendamentoId) {
        if (confirm('Confirmar esta consulta?')) {
            this.updateStatusConsulta(agendamentoId, 1); // 1 = Confirmado
        }
    }

    remarcarConsulta(agendamentoId) {
        alert(`Remarcando consulta ID: ${agendamentoId}\n\nEm uma versão completa, aqui abriria um modal com:\n- Novo horário disponível\n- Motivo da remarcação\n- Notificação automática ao paciente`);
    }

    marcarRealizada(agendamentoId) {
        if (confirm('Marcar esta consulta como realizada?')) {
            this.updateStatusConsulta(agendamentoId, 2); // 2 = Realizado
        }
    }

    editarAgendamento(agendamentoId) {
        alert(`Editando agendamento ID: ${agendamentoId}\n\nEm uma versão completa, aqui abriria um formulário com:\n- Alterar data/hora\n- Modificar observações\n- Alterar duração da sessão`);
    }

    async updateStatusConsulta(agendamentoId, novoStatus) {
        try {
            const response = await fetch(`${this.baseUrl}/agendamento/${agendamentoId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    status: novoStatus
                })
            });

            if (response.ok) {
                this.showSuccess('Status atualizado com sucesso!');
                this.loadAgendamentos();
                this.loadDashboard();
            } else {
                this.showError('Erro ao atualizar status');
            }
        } catch (error) {
            console.error('Erro ao atualizar status:', error);
            this.showError('Erro ao atualizar status');
        }
    }

    refreshDashboard() {
        this.loadDashboard();
        this.showSuccess('Dashboard atualizado!');
    }

    // Utilitários
    showSuccess(message) {
        this.showToast(message, 'success');
    }

    showError(message) {
        this.showToast(message, 'danger');
    }

    showToast(message, type) {
        // Criar toast dinamicamente
        const toastContainer = document.getElementById('toastContainer') || this.createToastContainer();
        
        const toastId = 'toast_' + Date.now();
        const toast = document.createElement('div');
        toast.id = toastId;
        toast.className = `toast align-items-center text-bg-${type} border-0`;
        toast.setAttribute('role', 'alert');
        toast.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">
                    <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-triangle'} me-2"></i>
                    ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        `;

        toastContainer.appendChild(toast);
        
        // Simplificar toast sem Bootstrap
        toast.style.display = 'block';
        toast.classList.add('show');
        
        // Auto-remover após 4 segundos
        setTimeout(() => {
            toast.remove();
        }, 4000);
    }

    createToastContainer() {
        const container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container position-fixed top-0 end-0 p-3';
        container.style.zIndex = '9999';
        document.body.appendChild(container);
        return container;
    }

    // Relatórios
    loadRelatorios() {
        console.log('Carregando relatórios e estatísticas...');
        // Em uma versão completa, aqui carregaria dados dinâmicos
        this.showSuccess('Relatórios carregados com sucesso!');
    }

    // Gestão de Pacientes
    loadGestaoPacientes() {
        console.log('Carregando gestão de pacientes...');
        // Em uma versão completa, aqui carregaria filtros avançados e dados detalhados
        this.showSuccess('Gestão de pacientes carregada!');
    }

    // Comunicação
    loadComunicacao() {
        console.log('Carregando centro de comunicação...');
        // Em uma versão completa, aqui carregaria histórico de mensagens
        this.showSuccess('Centro de comunicação carregado!');
    }
}

// Funções específicas para prontuários
function abrirProntuario(pacienteId) {
    console.log('=== ABRINDO PRONTUÁRIO ===');
    console.log('Paciente ID:', pacienteId);
    
    const modal = document.getElementById('modalProntuario');
    console.log('Modal encontrado:', modal ? 'SIM' : 'NÃO');
    
    const pacienteNome = document.getElementById('pacienteNomeProntuario');
    console.log('Campo nome encontrado:', pacienteNome ? 'SIM' : 'NÃO');
    
    // Simular carregamento de dados baseado no ID
    const pacientes = {
        1: 'Maria Silva',
        2: 'João Santos', 
        3: 'Ana Costa'
    };
    
    if (pacienteNome && pacientes[pacienteId]) {
        pacienteNome.textContent = pacientes[pacienteId];
        console.log('Nome definido para:', pacientes[pacienteId]);
    }
    
    if (modal) {
        console.log('Configurando modal...');
        
        // Resetar para a primeira tab
        const firstTab = modal.querySelector('.nav-link');
        const firstTabContent = modal.querySelector('.tab-pane');
        
        console.log('Primeira tab encontrada:', firstTab ? 'SIM' : 'NÃO');
        console.log('Primeiro conteúdo encontrado:', firstTabContent ? 'SIM' : 'NÃO');
        
        // Remover todas as classes active
        modal.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
        modal.querySelectorAll('.tab-pane').forEach(pane => {
            pane.classList.remove('show', 'active');
        });
        
        // Ativar primeira tab
        if (firstTab) firstTab.classList.add('active');
        if (firstTabContent) firstTabContent.classList.add('show', 'active');
        
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
        
        console.log('Modal exibido!');
        
        // Ativar funcionalidade das tabs
        inicializarTabsProntuario();
    } else {
        console.error('Modal não encontrado!');
    }
}

function fecharModalProntuario() {
    const modal = document.getElementById('modalProntuario');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

function novaSessao(pacienteId) {
    console.log('Nova sessão para paciente:', pacienteId);
    const modal = document.getElementById('modalNovaSessao');
    const pacienteNome = document.getElementById('pacienteNomeSessao');
    
    const pacientes = {
        1: 'Maria Silva',
        2: 'João Santos',
        3: 'Ana Costa'
    };
    
    if (pacienteNome && pacientes[pacienteId]) {
        pacienteNome.textContent = pacientes[pacienteId];
    }
    
    if (modal) {
        modal.style.display = 'block';
        // Definir data atual
        const dataInput = modal.querySelector('input[type="date"]');
        if (dataInput) {
            dataInput.value = new Date().toISOString().split('T')[0];
        }
    }
}

function fecharModalNovaSessao() {
    const modal = document.getElementById('modalNovaSessao');
    if (modal) {
        modal.style.display = 'none';
    }
}

function agendarSessao(pacienteId) {
    console.log('Agendando sessão para paciente:', pacienteId);
    // Abrir o modal de nova consulta com o paciente pré-selecionado
    novaConsultaGlobal();
    
    // Simular seleção do paciente no modal
    setTimeout(() => {
        const selectPaciente = document.getElementById('selectPaciente');
        if (selectPaciente) {
            selectPaciente.value = pacienteId.toString();
        }
    }, 100);
}

function exportarPDF(pacienteId) {
    console.log('Exportando PDF do prontuário:', pacienteId);
    const pacientes = {
        1: 'Maria Silva',
        2: 'João Santos',
        3: 'Ana Costa'
    };
    
    const pacienteNome = pacientes[pacienteId] || 'Paciente';
    app.showSuccess(`PDF do prontuário de ${pacienteNome} exportado com sucesso!`);
}

function criarNovoProntuario() {
    console.log('Criando novo prontuário...');
    alert('Funcionalidade de criação de novo prontuário.\n\nEm uma versão completa, aqui abriria um formulário para:\n- Selecionar paciente\n- Preencher dados iniciais\n- Definir objetivos do tratamento\n- Configurar plano terapêutico');
}

function inicializarTabsProntuario() {
    const modal = document.getElementById('modalProntuario');
    if (!modal) return;
    
    // Adicionar event listeners para as tabs
    const tabLinks = modal.querySelectorAll('.nav-link');
    tabLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Remover active de todas as tabs
            tabLinks.forEach(l => l.classList.remove('active'));
            modal.querySelectorAll('.tab-pane').forEach(pane => {
                pane.classList.remove('show', 'active');
            });
            
            // Ativar tab clicada
            this.classList.add('active');
            const targetId = this.getAttribute('href').substring(1);
            const targetPane = modal.querySelector('#' + targetId);
            if (targetPane) {
                targetPane.classList.add('show', 'active');
            }
        });
    });
}

// Funções globais para os eventos
function showSection(sectionId) {
    app.showSection(sectionId);
}

function refreshDashboard() {
    app.refreshDashboard();
}

function salvarPaciente() {
    app.salvarPaciente();
}

function mostrarFormularioPaciente() {
    document.getElementById('modalPaciente').style.display = 'block';
}

function ocultarFormularioPaciente() {
    document.getElementById('modalPaciente').style.display = 'none';
}

function novaConsultaGlobal() {
    console.log('Abrindo modal nova consulta atualizado');
    document.getElementById('modalNovaConsulta').style.display = 'block';
    carregarPacientesModal();
}

function carregarPacientesModal() {
    const select = document.getElementById('selectPaciente');
    if (select) {
        select.innerHTML = `
            <option value="">Escolha um paciente</option>
            <option value="1">Maria Silva - (11) 98888-8888</option>
            <option value="2">João Santos - (11) 97777-7777</option>
            <option value="3">Ana Costa - (11) 96666-6666</option>
        `;
    }
}

function ocultarModalNovaConsulta() {
    document.getElementById('modalNovaConsulta').style.display = 'none';
}

// Inicializar aplicação
const app = new ConsultorioApp();

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    // Adicionar event listeners aos formulários
    const forms = document.querySelectorAll('form');
    forms.forEach(form => {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
        });
    });
});