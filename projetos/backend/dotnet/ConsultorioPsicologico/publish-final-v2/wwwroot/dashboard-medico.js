// Estado global da aplicação médica
let appState = {
    token: localStorage.getItem('medicoToken'),
    currentUser: null,
    currentPatient: null,
    prontuarios: [],
    agendamentos: [],
    stats: {}
};

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    // Verificar se há dados de login do sistema principal
    const tipoUsuario = localStorage.getItem('tipoUsuario');
    const usuarioNome = localStorage.getItem('usuarioNome');
    
    if (tipoUsuario === 'Doutor' && usuarioNome) {
        // Usuário já está logado pelo sistema principal
        document.getElementById('userName').textContent = usuarioNome;
        initializeDashboard();
        return;
    }
    
    if (!appState.token) {
        showLoginPrompt();
        return;
    }

    initializeDashboard();
});

// Autenticação
function showLoginPrompt() {
    const email = prompt('Digite seu email:');
    const senha = prompt('Digite sua senha:');
    
    if (email && senha) {
        login(email, senha);
    } else {
        alert('Acesso negado. Redirecionando para página principal...');
        window.location.href = '/';
    }
}

async function login(email, senha) {
    try {
        showLoading(true);
        
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, senha })
        });

        const data = await response.json();

        if (response.ok) {
            if (data.tipoUsuario !== 2) { // 2 = Doutor
                alert('Acesso permitido apenas para médicos');
                return;
            }

            appState.token = data.token;
            appState.currentUser = data;
            localStorage.setItem('medicoToken', data.token);
            
            document.getElementById('userName').textContent = data.nome;
            initializeDashboard();
            
        } else {
            alert(data.message || 'Erro no login');
        }
    } catch (error) {
        console.error('Erro no login:', error);
        alert('Erro de conexão');
    } finally {
        showLoading(false);
    }
}

function logout() {
    localStorage.removeItem('medicoToken');
    appState.token = null;
    window.location.href = '/';
}

// Inicialização do dashboard
async function initializeDashboard() {
    try {
        await Promise.all([
            loadStats(),
            loadProntuariosProntos()
        ]);
        
        // Inicializar sistema de notificações
        inicializarNotificacoes();
        
    } catch (error) {
        console.error('Erro ao inicializar dashboard:', error);
        showAlert('Erro ao carregar dados do dashboard', 'danger');
    }
}

// Inicializar sistema de notificações
function inicializarNotificacoes() {
    // Mostrar boas-vindas
    window.sistemaNotificacoes.info(
        `Bem-vindo ao dashboard médico! Sistema de notificações ativo.`,
        '👨‍⚕️ Sistema Ativo'
    );
    
    // Configurar notificações específicas para médicos
    window.sistemaNotificacoes.configurar({
        habilitarDesktop: true,
        habilitarSom: true
    });
}

// Carregar estatísticas
async function loadStats() {
    try {
        const response = await fetch('/api/preenchimento/estatisticas-medico', {
            headers: {
                'Authorization': `Bearer ${appState.token}`
            }
        });

        if (response.ok) {
            const stats = await response.json();
            appState.stats = stats;
            updateStatsUI(stats);
        }
    } catch (error) {
        console.error('Erro ao carregar estatísticas:', error);
        // Usar dados mock temporários quando API falha
        const mockStats = {
            prontuariosProntos: 0,
            pacientesHoje: 0,
            sessoesHoje: 0,
            tempoMedioSessao: 0
        };
        appState.stats = mockStats;
        updateStatsUI(mockStats);
        console.warn('Usando dados mock para estatísticas');
    }
}

function updateStatsUI(stats) {
    document.getElementById('statProntos').textContent = stats.prontuariosProntos || 0;
    document.getElementById('statPacientesHoje').textContent = stats.pacientesHoje || 0;
    document.getElementById('statSessoesHoje').textContent = stats.sessoesHoje || 0;
    document.getElementById('statTempoMedio').textContent = `${stats.tempoMedioSessao || 0}min`;
}

// Carregar prontuários prontos
async function loadProntuariosProntos() {
    try {
        showLoading(true);
        
        const response = await fetch('/api/preenchimento/medico/prontos-consulta', {
            headers: {
                'Authorization': `Bearer ${appState.token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            appState.prontuarios = data.prontuarios;
            renderProntuarios(data.prontuarios);
        } else {
            throw new Error('Erro ao carregar prontuários');
        }
    } catch (error) {
        console.error('Erro ao carregar prontuários prontos:', error);
        showAlert('Erro ao carregar prontuários prontos', 'danger');
    } finally {
        showLoading(false);
    }
}

function renderProntuarios(prontuarios) {
    const patientList = document.getElementById('patientList');
    
    if (prontuarios.length === 0) {
        patientList.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">✅</div>
                <h3>Nenhum prontuário pendente</h3>
                <p>Todos os prontuários foram revisados!</p>
            </div>
        `;
        return;
    }

    patientList.innerHTML = prontuarios.map(prontuario => `
        <li class="patient-item">
            <div class="patient-header">
                <div class="patient-info">
                    <h3>${prontuario.nomePaciente}</h3>
                    <div class="patient-details">
                        📧 ${prontuario.emailPaciente} <br>
                        📱 ${prontuario.telefonePaciente} <br>
                        📅 <strong>Validado:</strong> ${formatDateTime(prontuario.dataValidacao)} <br>
                        🏥 <strong>Próxima consulta:</strong> ${prontuario.proximaConsulta ? formatDateTime(prontuario.proximaConsulta) : 'Não agendada'}
                    </div>
                    ${prontuario.queixaPrincipal ? `
                        <div class="patient-summary">
                            <strong>🎯 Queixa Principal:</strong> ${prontuario.queixaPrincipal.substring(0, 150)}${prontuario.queixaPrincipal.length > 150 ? '...' : ''}
                        </div>
                    ` : ''}
                </div>
                <div>
                    <span class="status-badge ${prontuario.prioridade ? 'status-priority' : 'status-ready'}">
                        ${prontuario.prioridade ? '🔥 Prioridade' : '✅ Pronto'}
                    </span>
                </div>
            </div>
            <div class="patient-actions">
                <button class="btn btn-primary btn-sm" onclick="visualizarProntuario(${prontuario.prontuarioId}, '${prontuario.nomePaciente}')">
                    👁️ Ver Prontuário
                </button>
                <button class="btn btn-success btn-sm" onclick="iniciarSessao(${prontuario.prontuarioId}, '${prontuario.nomePaciente}')">
                    ✍️ Registrar Sessão
                </button>
                <button class="btn btn-info btn-sm" onclick="verHistorico(${prontuario.prontuarioId})">
                    📚 Histórico
                </button>
            </div>
        </li>
    `).join('');
}

// Visualizar prontuário completo
async function visualizarProntuario(prontuarioId, nomePaciente) {
    try {
        showLoading(true);
        
        const response = await fetch(`/api/prontuario/paciente/${prontuarioId}`, {
            headers: {
                'Authorization': `Bearer ${appState.token}`
            }
        });

        if (response.ok) {
            const prontuario = await response.json();
            renderProntuarioModal(prontuario, nomePaciente);
            showModal('prontuarioModal');
        } else {
            throw new Error('Erro ao carregar prontuário');
        }
    } catch (error) {
        console.error('Erro ao visualizar prontuário:', error);
        showAlert('Erro ao carregar prontuário: ' + error.message, 'danger');
    } finally {
        showLoading(false);
    }
}

function renderProntuarioModal(prontuario, nomePaciente) {
    const content = document.getElementById('prontuarioContent');
    
    content.innerHTML = `
        <div style="background: #f8f9fa; padding: 20px; border-radius: 10px; margin-bottom: 20px;">
            <h3 style="color: #667eea; margin-bottom: 10px;">${nomePaciente}</h3>
            <div style="display: grid; gap: 10px; font-size: 14px;">
                <div><strong>Email:</strong> ${prontuario.paciente?.email || 'N/A'}</div>
                <div><strong>Telefone:</strong> ${prontuario.paciente?.telefone || 'N/A'}</div>
                <div><strong>Data de Nascimento:</strong> ${prontuario.paciente?.dataNascimento ? formatDate(prontuario.paciente.dataNascimento) : 'N/A'}</div>
                <div><strong>Prontuário criado:</strong> ${formatDateTime(prontuario.dataCriacao)}</div>
            </div>
        </div>

        ${prontuario.queixaPrincipal ? `
            <div class="prontuario-section">
                <h4>🎯 Queixa Principal</h4>
                <p>${prontuario.queixaPrincipal}</p>
            </div>
        ` : ''}

        ${prontuario.historiaDoencaAtual ? `
            <div class="prontuario-section">
                <h4>📋 História da Doença Atual</h4>
                <p>${prontuario.historiaDoencaAtual}</p>
            </div>
        ` : ''}

        ${prontuario.historicoMedico ? `
            <div class="prontuario-section">
                <h4>🏥 Histórico Médico</h4>
                <p>${prontuario.historicoMedico}</p>
            </div>
        ` : ''}

        ${prontuario.medicamentosUso ? `
            <div class="prontuario-section">
                <h4>💊 Medicamentos em Uso</h4>
                <p>${prontuario.medicamentosUso}</p>
            </div>
        ` : ''}

        ${prontuario.historicoFamiliar ? `
            <div class="prontuario-section">
                <h4>👨‍👩‍👧‍👦 Histórico Familiar</h4>
                <p>${prontuario.historicoFamiliar}</p>
            </div>
        ` : ''}

        ${prontuario.historicoSocial ? `
            <div class="prontuario-section">
                <h4>🏠 Histórico Social</h4>
                <p>${prontuario.historicoSocial}</p>
            </div>
        ` : ''}

        ${prontuario.objetivosTherapia ? `
            <div class="prontuario-section">
                <h4>🎯 Objetivos da Terapia</h4>
                <p>${prontuario.objetivosTherapia}</p>
            </div>
        ` : ''}

        ${prontuario.sintomasAtuais ? `
            <div class="prontuario-section">
                <h4>⚠️ Sintomas Atuais (Preenchido pelo Paciente)</h4>
                <p>${prontuario.sintomasAtuais}</p>
            </div>
        ` : ''}

        ${prontuario.expectativasConsulta ? `
            <div class="prontuario-section">
                <h4>💭 Expectativas para a Consulta</h4>
                <p>${prontuario.expectativasConsulta}</p>
            </div>
        ` : ''}

        ${prontuario.escalaDor ? `
            <div class="prontuario-section">
                <h4>📊 Escala de Desconforto Emocional</h4>
                <p><strong>${prontuario.escalaDor}/10</strong></p>
            </div>
        ` : ''}

        ${prontuario.sessoes && prontuario.sessoes.length > 0 ? `
            <div class="prontuario-section">
                <h4>📝 Sessões Anteriores (${prontuario.sessoes.length})</h4>
                ${prontuario.sessoes.slice(0, 3).map(sessao => `
                    <div style="background: white; padding: 15px; margin: 10px 0; border-radius: 8px; border-left: 3px solid #28a745;">
                        <div style="font-weight: bold; margin-bottom: 5px;">
                            Sessão ${sessao.numeroSessao} - ${formatDateTime(sessao.dataSessao)}
                        </div>
                        <div style="font-size: 14px; color: #666;">
                            ${sessao.resumoSessao ? sessao.resumoSessao.substring(0, 200) : 'Sem resumo'}
                            ${sessao.resumoSessao && sessao.resumoSessao.length > 200 ? '...' : ''}
                        </div>
                    </div>
                `).join('')}
                ${prontuario.sessoes.length > 3 ? `<p style="text-align: center; color: #666; font-style: italic;">E mais ${prontuario.sessoes.length - 3} sessões...</p>` : ''}
            </div>
        ` : ''}

        <div style="display: flex; gap: 15px; justify-content: flex-end; margin-top: 30px; padding-top: 20px; border-top: 2px solid #eee;">
            <button class="btn btn-success" onclick="iniciarSessao(${prontuario.id}, '${nomePaciente}')">✍️ Registrar Nova Sessão</button>
            <button class="btn btn-info" onclick="marcarComoRevisado(${prontuario.id})">✅ Marcar como Revisado</button>
            <button class="btn" onclick="closeModal('prontuarioModal')">❌ Fechar</button>
        </div>
    `;
}

// Iniciar nova sessão
function iniciarSessao(prontuarioId, nomePaciente) {
    appState.currentPatient = { id: prontuarioId, nome: nomePaciente };
    
    document.getElementById('pacienteSelecionado').innerHTML = `
        <div style="background: #e8f5e8; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
            <h4 style="color: #28a745;">👤 ${nomePaciente}</h4>
            <p style="margin: 0; color: #666;">Registrando nova sessão de terapia</p>
        </div>
    `;
    
    // Definir data/hora atual
    const agora = new Date();
    agora.setMinutes(agora.getMinutes() - agora.getTimezoneOffset());
    document.getElementById('dataSessao').value = agora.toISOString().slice(0, 16);
    
    // Limpar campos
    document.getElementById('objetivosSessao').value = '';
    document.getElementById('resumoSessao').value = '';
    document.getElementById('tecnicasUtilizadas').value = '';
    document.getElementById('observacoesPaciente').value = '';
    document.getElementById('avaliacaoProgresso').value = '';
    document.getElementById('planoProxima').value = '';
    
    closeModal('prontuarioModal');
    showModal('sessaoModal');
}

// Salvar sessão
async function salvarSessao() {
    if (!appState.currentPatient) return;

    const dataSessao = document.getElementById('dataSessao').value;
    const objetivosSessao = document.getElementById('objetivosSessao').value;
    const resumoSessao = document.getElementById('resumoSessao').value;
    const tecnicasUtilizadas = document.getElementById('tecnicasUtilizadas').value;
    const observacoesPaciente = document.getElementById('observacoesPaciente').value;
    const avaliacaoProgresso = document.getElementById('avaliacaoProgresso').value;
    const planoProxima = document.getElementById('planoProxima').value;

    if (!dataSessao || !resumoSessao) {
        showAlert('Por favor, preencha ao menos a data e o resumo da sessão', 'danger');
        return;
    }

    try {
        showLoading(true);
        
        const response = await fetch(`/api/prontuario/${appState.currentPatient.id}/sessoes`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${appState.token}`
            },
            body: JSON.stringify({
                dataSessao: new Date(dataSessao).toISOString(),
                objetivosSessao,
                resumoSessao,
                tecnicasUtilizadas,
                observacoesPaciente,
                planoProximaSessao: planoProxima,
                avaliacaoProgresso
            })
        });

        if (response.ok) {
            const sessao = await response.json();
            // Notificação de sucesso
            window.sistemaNotificacoes.sucesso(
                `Sessão registrada para ${appState.currentPatient.nome}`,
                '✅ Sessão Concluída'
            );
            closeModal('sessaoModal');
            
            // Atualizar listas
            await Promise.all([loadStats(), loadProntuariosProntos()]);
        } else {
            const error = await response.json();
            throw new Error(error.message || 'Erro ao salvar sessão');
        }
    } catch (error) {
        console.error('Erro ao salvar sessão:', error);
        showAlert('Erro ao salvar sessão: ' + error.message, 'danger');
    } finally {
        showLoading(false);
    }
}

// Marcar como revisado
async function marcarComoRevisado(prontuarioId) {
    try {
        const response = await fetch(`/api/preenchimento/marcar-revisado/${prontuarioId}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${appState.token}`
            }
        });

        if (response.ok) {
            // Notificação de prontuário revisado
            window.sistemaNotificacoes.sucesso(
                'Prontuário marcado como revisado e liberado para consulta',
                '✅ Prontuário Aprovado'
            );
            closeModal('prontuarioModal');
            
            // Atualizar listas
            await Promise.all([loadStats(), loadProntuariosProntos()]);
        } else {
            const error = await response.json();
            throw new Error(error.message || 'Erro ao marcar como revisado');
        }
    } catch (error) {
        console.error('Erro ao marcar como revisado:', error);
        showAlert('Erro: ' + error.message, 'danger');
    }
}

// Ver histórico completo
async function verHistorico(prontuarioId) {
    try {
        const response = await fetch(`/api/prontuario/${prontuarioId}/historico`, {
            headers: {
                'Authorization': `Bearer ${appState.token}`
            }
        });

        if (response.ok) {
            const historico = await response.json();
            
            const modal = document.createElement('div');
            modal.innerHTML = `
                <div class="modal" style="display: block;">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h3 class="modal-title">📚 Histórico Completo - ${historico.paciente}</h3>
                            <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
                        </div>
                        <div class="modal-body">
                            <div style="display: grid; gap: 15px; margin-bottom: 25px;">
                                <div><strong>Início do tratamento:</strong> ${formatDate(historico.dataInicio)}</div>
                                <div><strong>Total de sessões:</strong> ${historico.totalSessoes}</div>
                                <div><strong>Última sessão:</strong> ${historico.ultimaSessao ? formatDate(historico.ultimaSessao) : 'Nenhuma'}</div>
                                <div><strong>Próxima sessão:</strong> ${historico.proximaSessao ? formatDateTime(historico.proximaSessao) : 'Não agendada'}</div>
                                <div><strong>Total de faltas:</strong> ${historico.totalFaltas}</div>
                                <div><strong>Remarcações:</strong> ${historico.totalRemarcacoes}</div>
                            </div>
                            
                            ${historico.queixaPrincipal ? `
                                <div class="prontuario-section">
                                    <h4>🎯 Queixa Principal</h4>
                                    <p>${historico.queixaPrincipal}</p>
                                </div>
                            ` : ''}
                            
                            ${historico.objetivosTherapia ? `
                                <div class="prontuario-section">
                                    <h4>🎯 Objetivos da Terapia</h4>
                                    <p>${historico.objetivosTherapia}</p>
                                </div>
                            ` : ''}
                            
                            ${historico.sessoes.length > 0 ? `
                                <div class="prontuario-section">
                                    <h4>📝 Resumo das Sessões</h4>
                                    ${historico.sessoes.map(sessao => `
                                        <div style="background: white; padding: 15px; margin: 10px 0; border-radius: 8px; border-left: 3px solid #667eea;">
                                            <div style="font-weight: bold; margin-bottom: 5px;">
                                                Sessão ${sessao.numeroSessao} - ${formatDateTime(sessao.dataSessao)}
                                            </div>
                                            <div style="font-size: 14px; color: #333; line-height: 1.5;">
                                                ${sessao.resumoSessao || 'Sem resumo'}
                                            </div>
                                            ${sessao.avaliacaoProgresso ? `
                                                <div style="margin-top: 10px; padding: 10px; background: #f0f8ff; border-radius: 5px; font-size: 13px;">
                                                    <strong>Progresso:</strong> ${sessao.avaliacaoProgresso}
                                                </div>
                                            ` : ''}
                                        </div>
                                    `).join('')}
                                </div>
                            ` : ''}
                            
                            <div style="text-align: right; margin-top: 20px;">
                                <button class="btn" onclick="this.closest('.modal').remove()">Fechar</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }
    } catch (error) {
        console.error('Erro ao carregar histórico:', error);
        showAlert('Erro ao carregar histórico: ' + error.message, 'danger');
    }
}

// Ações rápidas
function refreshProntuarios() {
    loadProntuariosProntos();
    loadStats();
}

function criarNovaSessao() {
    const pacienteId = prompt('Digite o ID do paciente:');
    if (!pacienteId) return;

    // Buscar nome do paciente
    const prontuario = appState.prontuarios.find(p => p.prontuarioId == pacienteId);
    if (prontuario) {
        iniciarSessao(parseInt(pacienteId), prontuario.nomePaciente);
    } else {
        alert('Paciente não encontrado na lista atual. Verifique o ID.');
    }
}

function abrirCalendario() {
    window.location.href = 'calendario-agendamentos.html';
}

function verEstatisticasCompletas() {
    if (!appState.stats) return;

    const modal = document.createElement('div');
    modal.innerHTML = `
        <div class="modal" style="display: block;">
            <div class="modal-content">
                <div class="modal-header">
                    <h3 class="modal-title">📊 Estatísticas Médicas Detalhadas</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
                </div>
                <div class="modal-body">
                    <div style="display: grid; gap: 15px;">
                        <div><strong>Prontuários Prontos:</strong> ${appState.stats.prontuariosProntos}</div>
                        <div><strong>Pacientes Agendados Hoje:</strong> ${appState.stats.pacientesHoje}</div>
                        <div><strong>Sessões Realizadas Hoje:</strong> ${appState.stats.sessoesHoje}</div>
                        <div><strong>Tempo Médio por Sessão:</strong> ${appState.stats.tempoMedioSessao} minutos</div>
                        <div><strong>Pacientes em Tratamento:</strong> ${appState.stats.pacientesAtivos || 'N/A'}</div>
                        <div><strong>Taxa de Comparecimento:</strong> ${appState.stats.taxaComparecimento || 'N/A'}%</div>
                        <div><strong>Total de Sessões (Mês):</strong> ${appState.stats.sessoesMesAtual || 'N/A'}</div>
                    </div>
                    <div style="text-align: right; margin-top: 20px;">
                        <button class="btn" onclick="this.closest('.modal').remove()">Fechar</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

// Funções auxiliares
function showModal(modalId) {
    document.getElementById(modalId).style.display = 'block';
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
    appState.currentPatient = null;
}

function showLoading(show) {
    const loading = document.getElementById('loading');
    if (show) {
        loading.classList.add('show');
    } else {
        loading.classList.remove('show');
    }
}

function showAlert(message, type) {
    const alerts = document.getElementById('alerts');
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.innerHTML = message;
    
    alerts.appendChild(alertDiv);
    
    // Auto-remover após 5 segundos
    setTimeout(() => {
        alertDiv.remove();
    }, 5000);
    
    // Scroll para o topo
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function formatDateTime(dateString) {
    if (!dateString) return '-';
    
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR') + ' às ' + 
           date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function formatDate(dateString) {
    if (!dateString) return '-';
    
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR');
}

// Fechar modais ao clicar fora
window.onclick = function(event) {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        if (event.target === modal) {
            modal.style.display = 'none';
            appState.currentPatient = null;
        }
    });
}

// Auto-refresh a cada 60 segundos
setInterval(() => {
    if (appState.token) {
        loadStats();
        loadProntuariosProntos();
    }
}, 60000);