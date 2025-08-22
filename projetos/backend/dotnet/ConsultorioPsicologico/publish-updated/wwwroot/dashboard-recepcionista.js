// Estado global da aplicação
let appState = {
    token: localStorage.getItem('recepcionistaToken'),
    currentUser: null,
    currentPatient: null,
    prontuarios: [],
    stats: {}
};

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    // Verificar se há dados de login do sistema principal
    const tipoUsuario = localStorage.getItem('tipoUsuario');
    const usuarioNome = localStorage.getItem('usuarioNome');
    
    if (tipoUsuario === 'Recepcionista' && usuarioNome) {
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
            if (data.tipoUsuario !== 3) { // 3 = Recepcionista
                alert('Acesso permitido apenas para recepcionistas');
                return;
            }

            appState.token = data.token;
            appState.currentUser = data;
            localStorage.setItem('recepcionistaToken', data.token);
            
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
    localStorage.removeItem('recepcionistaToken');
    appState.token = null;
    window.location.href = '/';
}

// Inicialização do dashboard
async function initializeDashboard() {
    try {
        await Promise.all([
            loadStats(),
            loadPendentes()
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
        `Sistema de notificações ativo para a recepção`,
        '👩‍💼 Recepção Online'
    );
    
    // Configurar notificações específicas para recepcionistas
    window.sistemaNotificacoes.configurar({
        habilitarDesktop: true,
        habilitarSom: true,
        maxNotificacoes: 6 // Mais notificações para recepção
    });
}

// Carregar estatísticas
async function loadStats() {
    try {
        const response = await fetch('/api/preenchimento/estatisticas', {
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
    }
}

function updateStatsUI(stats) {
    document.getElementById('statPendentes').textContent = stats.pacientePreencheu || 0;
    document.getElementById('statValidados').textContent = stats.validadoRecepcionista || 0;
    document.getElementById('statTotal').textContent = stats.totalProntuarios || 0;
    document.getElementById('statTaxa').textContent = `${stats.taxaPreenchimentoPaciente || 0}%`;
}

// Carregar prontuários pendentes
async function loadPendentes() {
    try {
        showLoading(true);
        
        const response = await fetch('/api/preenchimento/pendentes-validacao', {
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
        console.error('Erro ao carregar prontuários pendentes:', error);
        showAlert('Erro ao carregar prontuários pendentes', 'danger');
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
                <p>Todos os prontuários estão validados!</p>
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
                        📋 <strong>Queixa:</strong> ${prontuario.queixaPrincipal?.substring(0, 100)}${prontuario.queixaPrincipal?.length > 100 ? '...' : ''} <br>
                        📅 <strong>Preenchido:</strong> ${formatDateTime(prontuario.dataPreenchimento)} <br>
                        ${prontuario.temInformacoesEmergencia ? '🚨 <span style="color: #28a745;">Com contato de emergência</span>' : '⚠️ <span style="color: #ffc107;">Sem contato de emergência</span>'}
                    </div>
                </div>
                <div>
                    <span class="status-badge status-pending">Pendente</span>
                </div>
            </div>
            <div class="patient-actions">
                <button class="btn btn-success btn-sm" onclick="openValidationModal(${prontuario.prontuarioId}, '${prontuario.nomePaciente}')">
                    ✅ Validar Dados
                </button>
                <button class="btn btn-warning btn-sm" onclick="openCorrectionModal(${prontuario.prontuarioId}, '${prontuario.nomePaciente}')">
                    📝 Solicitar Correção
                </button>
            </div>
        </li>
    `).join('');
}

// Modais
function openValidationModal(prontuarioId, nomePatient) {
    appState.currentPatient = { id: prontuarioId, nome: nomePatient };
    
    // Encontrar dados completos do prontuário
    const prontuario = appState.prontuarios.find(p => p.prontuarioId === prontuarioId);
    
    const summaryHtml = `
        <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
            <h4 style="margin-bottom: 10px;">${prontuario.nomePaciente}</h4>
            <div style="font-size: 0.9em; line-height: 1.6;">
                <strong>Email:</strong> ${prontuario.emailPaciente} <br>
                <strong>Telefone:</strong> ${prontuario.telefonePaciente} <br>
                <strong>Queixa Principal:</strong> ${prontuario.queixaPrincipal} <br>
                <strong>Data Preenchimento:</strong> ${formatDateTime(prontuario.dataPreenchimento)} <br>
                <strong>Contato Emergência:</strong> ${prontuario.temInformacoesEmergencia ? '✅ Sim' : '❌ Não'}
            </div>
        </div>
    `;
    
    document.getElementById('patientSummary').innerHTML = summaryHtml;
    document.getElementById('observacoesValidacao').value = '';
    showModal('validationModal');
}

function openCorrectionModal(prontuarioId, nomePatient) {
    appState.currentPatient = { id: prontuarioId, nome: nomePatient };
    document.getElementById('motivoCorrecao').value = '';
    showModal('correctionModal');
}

async function validarProntuario() {
    if (!appState.currentPatient) return;

    const observacoes = document.getElementById('observacoesValidacao').value;
    
    try {
        const response = await fetch(`/api/preenchimento/validar/${appState.currentPatient.id}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${appState.token}`
            },
            body: JSON.stringify(observacoes)
        });

        if (response.ok) {
            const data = await response.json();
            // Notificação de prontuário validado
            window.sistemaNotificacoes.sucesso(
                `Prontuário de ${data.pacienteNome} validado e enviado para o médico`,
                '✅ Prontuário Validado'
            );
            closeModal('validationModal');
            
            // Atualizar listas
            await Promise.all([loadStats(), loadPendentes()]);
        } else {
            const error = await response.json();
            throw new Error(error.message || 'Erro ao validar prontuário');
        }
    } catch (error) {
        console.error('Erro ao validar prontuário:', error);
        showAlert('Erro ao validar prontuário: ' + error.message, 'danger');
    }
}

function solicitarCorrecao() {
    closeModal('validationModal');
    showModal('correctionModal');
}

async function enviarSolicitacaoCorrecao() {
    if (!appState.currentPatient) return;

    const motivo = document.getElementById('motivoCorrecao').value.trim();
    
    if (!motivo) {
        showAlert('Por favor, digite o motivo da correção', 'danger');
        return;
    }

    try {
        const response = await fetch(`/api/preenchimento/solicitar-correcao/${appState.currentPatient.id}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${appState.token}`
            },
            body: JSON.stringify(motivo)
        });

        if (response.ok) {
            const data = await response.json();
            showAlert(`📝 Solicitação de correção enviada! O paciente será notificado.`, 'info');
            closeModal('correctionModal');
            
            // Atualizar listas
            await Promise.all([loadStats(), loadPendentes()]);
        } else {
            const error = await response.json();
            throw new Error(error.message || 'Erro ao solicitar correção');
        }
    } catch (error) {
        console.error('Erro ao solicitar correção:', error);
        showAlert('Erro ao solicitar correção: ' + error.message, 'danger');
    }
}

// Ações rápidas
function refreshPendentes() {
    loadPendentes();
    loadStats();
}

function gerarLinkPaciente() {
    const pacienteId = prompt('Digite o ID do paciente:');
    if (!pacienteId) return;

    generatePatientLink(parseInt(pacienteId));
}

async function generatePatientLink(pacienteId) {
    try {
        const response = await fetch(`/api/preenchimento/gerar-link/${pacienteId}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${appState.token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            
            const modal = document.createElement('div');
            modal.innerHTML = `
                <div class="modal" style="display: block;">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h3 class="modal-title">🔗 Link Gerado</h3>
                            <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
                        </div>
                        <div class="modal-body">
                            <div class="form-group">
                                <label>Link de Acesso (válido até ${formatDateTime(data.validoAte)}):</label>
                                <input type="text" value="${data.linkCompleto}" id="generatedLink" readonly style="font-size: 12px;">
                            </div>
                            <div style="display: flex; gap: 10px; justify-content: flex-end; margin-top: 20px;">
                                <button class="btn" onclick="copyToClipboard('generatedLink')">📋 Copiar</button>
                                <button class="btn btn-success" onclick="this.closest('.modal').remove()">✅ OK</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        } else {
            const error = await response.json();
            throw new Error(error.message || 'Erro ao gerar link');
        }
    } catch (error) {
        console.error('Erro ao gerar link:', error);
        showAlert('Erro ao gerar link: ' + error.message, 'danger');
    }
}

function verEstatisticas() {
    if (!appState.stats) return;

    const modal = document.createElement('div');
    modal.innerHTML = `
        <div class="modal" style="display: block;">
            <div class="modal-content">
                <div class="modal-header">
                    <h3 class="modal-title">📊 Estatísticas Detalhadas</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
                </div>
                <div class="modal-body">
                    <div style="display: grid; gap: 15px;">
                        <div><strong>Aguardando Paciente:</strong> ${appState.stats.aguardandoPaciente}</div>
                        <div><strong>Paciente Preencheu:</strong> ${appState.stats.pacientePreencheu}</div>
                        <div><strong>Validado Recepcionista:</strong> ${appState.stats.validadoRecepcionista}</div>
                        <div><strong>Pronto para Consulta:</strong> ${appState.stats.prontoConsulta}</div>
                        <div><strong>Finalizados:</strong> ${appState.stats.finalizados}</div>
                        <div><strong>Total de Prontuários:</strong> ${appState.stats.totalProntuarios}</div>
                        <div><strong>Taxa de Preenchimento:</strong> ${appState.stats.taxaPreenchimentoPaciente}%</div>
                        <div><strong>Tempo Médio:</strong> ${appState.stats.tempoMedioPreenchimento}h</div>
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

function copyToClipboard(elementId) {
    const element = document.getElementById(elementId);
    element.select();
    document.execCommand('copy');
    showAlert('Link copiado para a área de transferência!', 'success');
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

// Funções da Fila de Atendimento
async function loadFilaAtendimento() {
    try {
        const response = await fetch('/api/agendamento/fila/atual', {
            headers: {
                'Authorization': `Bearer ${appState.token}`
            }
        });

        if (response.ok) {
            const fila = await response.json();
            displayFilaAtendimento(fila);
            updateQueueStats(fila);
        } else {
            throw new Error('Erro ao carregar fila');
        }
    } catch (error) {
        console.error('Erro ao carregar fila:', error);
        document.getElementById('queueList').innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">❌</div>
                <h3>Erro ao carregar fila</h3>
                <p>Tente atualizar a página.</p>
            </div>
        `;
    }
}

function displayFilaAtendimento(fila) {
    const queueList = document.getElementById('queueList');
    
    if (!fila || fila.length === 0) {
        queueList.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">👥</div>
                <h3>Nenhum paciente na fila</h3>
                <p>Pacientes que fizerem check-in aparecerão aqui.</p>
            </div>
        `;
        return;
    }

    queueList.innerHTML = fila.map((item, index) => {
        const checkinTime = item.horarioCheckin ? new Date(item.horarioCheckin) : null;
        const appointmentTime = new Date(item.dataHora);
        const waitingMinutes = Math.floor((Date.now() - appointmentTime.getTime()) / (1000 * 60));
        const isPriority = waitingMinutes > 30;

        return `
            <div class="queue-item ${isPriority ? 'priority' : ''}">
                <div class="queue-position">${index + 1}</div>
                
                <div class="patient-queue-info">
                    <h4>${item.paciente}</h4>
                    <p>📅 Consulta: ${appointmentTime.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})}</p>
                    ${checkinTime ? `<p class="checkin-time">✅ Check-in: ${checkinTime.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})}</p>` : ''}
                    ${waitingMinutes > 0 ? `<p class="waiting-time">⏰ Aguardando: ${waitingMinutes} min</p>` : ''}
                </div>
                
                <div class="queue-actions">
                    <button class="btn btn-call btn-small" onclick="chamarPaciente(${item.id}, '${item.paciente}')">
                        📢 Chamar
                    </button>
                    <button class="btn btn-info btn-small" onclick="verDetalhesPaciente(${item.id})">
                        👁️ Ver
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function updateQueueStats(fila) {
    document.getElementById('totalFila').textContent = fila.length;
    
    if (fila.length > 0) {
        const nextAppointment = new Date(fila[0].dataHora);
        document.getElementById('proximoAtendimento').textContent = 
            nextAppointment.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
        
        // Calcular tempo médio de espera
        const totalWaitTime = fila.reduce((total, item) => {
            const appointmentTime = new Date(item.dataHora);
            const waitingMinutes = Math.max(0, Math.floor((Date.now() - appointmentTime.getTime()) / (1000 * 60)));
            return total + waitingMinutes;
        }, 0);
        
        const avgWaitTime = Math.floor(totalWaitTime / fila.length);
        document.getElementById('tempoMedioEspera').textContent = `${avgWaitTime} min`;
    } else {
        document.getElementById('proximoAtendimento').textContent = '--:--';
        document.getElementById('tempoMedioEspera').textContent = '0 min';
    }
}

async function refreshFilaAtendimento() {
    await loadFilaAtendimento();
}

function abrirCalendario() {
    window.location.href = 'calendario-agendamentos.html';
}

function abrirCheckinExterno() {
    const checkinUrl = `${window.location.origin}/checkin.html`;
    
    const modal = document.createElement('div');
    modal.innerHTML = `
        <div class="modal" style="display: block;">
            <div class="modal-content">
                <div class="modal-header">
                    <h3 class="modal-title">📱 Link do Check-in</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label>Link para Check-in dos Pacientes:</label>
                        <input type="text" value="${checkinUrl}" id="checkinLink" readonly>
                    </div>
                    <p style="margin: 15px 0; color: #666;">
                        Os pacientes podem usar este link para fazer check-in quando chegarem à clínica.
                    </p>
                    <div style="display: flex; gap: 10px; justify-content: flex-end; margin-top: 20px;">
                        <button class="btn" onclick="copyToClipboard('checkinLink')">📋 Copiar Link</button>
                        <button class="btn btn-success" onclick="window.open('${checkinUrl}', '_blank')">🔗 Abrir</button>
                        <button class="btn" onclick="this.closest('.modal').remove()">Fechar</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

async function chamarPaciente(agendamentoId, nomePaciente) {
    if (!confirm(`Chamar paciente ${nomePaciente} para atendimento?`)) return;

    try {
        const response = await fetch(`/api/agendamento/${agendamentoId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${appState.token}`
            },
            body: JSON.stringify({
                status: 6, // EmConsulta
                observacoes: `Chamado para atendimento às ${new Date().toLocaleTimeString('pt-BR')}`
            })
        });

        if (response.ok) {
            showAlert(`Paciente ${nomePaciente} chamado para atendimento!`, 'success');
            await loadFilaAtendimento(); // Recarregar fila
        } else {
            throw new Error('Erro ao chamar paciente');
        }
    } catch (error) {
        console.error('Erro ao chamar paciente:', error);
        showAlert('Erro ao chamar paciente: ' + error.message, 'danger');
    }
}

async function verDetalhesPaciente(agendamentoId) {
    try {
        const response = await fetch(`/api/agendamento/${agendamentoId}`, {
            headers: {
                'Authorization': `Bearer ${appState.token}`
            }
        });

        if (response.ok) {
            const agendamento = await response.json();
            mostrarDetalhesModal(agendamento);
        } else {
            throw new Error('Erro ao carregar detalhes');
        }
    } catch (error) {
        console.error('Erro ao carregar detalhes:', error);
        showAlert('Erro ao carregar detalhes do paciente', 'danger');
    }
}

function mostrarDetalhesModal(agendamento) {
    const modal = document.createElement('div');
    modal.innerHTML = `
        <div class="modal" style="display: block;">
            <div class="modal-content">
                <div class="modal-header">
                    <h3 class="modal-title">👤 Detalhes do Paciente</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
                </div>
                <div class="modal-body">
                    <div style="display: grid; gap: 10px;">
                        <div><strong>Nome:</strong> ${agendamento.paciente.nome}</div>
                        <div><strong>Email:</strong> ${agendamento.paciente.email}</div>
                        <div><strong>Telefone:</strong> ${agendamento.paciente.telefone}</div>
                        <div><strong>Consulta:</strong> ${formatDateTime(agendamento.dataHora)}</div>
                        <div><strong>Duração:</strong> ${agendamento.duracaoMinutos} minutos</div>
                        <div><strong>Status:</strong> ${agendamento.status}</div>
                        ${agendamento.observacoes ? `<div><strong>Observações:</strong> ${agendamento.observacoes}</div>` : ''}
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

// Atualizar inicialização
const originalInitializeDashboard = initializeDashboard;
initializeDashboard = function() {
    originalInitializeDashboard.call(this);
    loadFilaAtendimento();
};

// Auto-refresh a cada 30 segundos (incluindo fila)
setInterval(() => {
    if (appState.token) {
        loadStats();
        loadPendentes();
        loadFilaAtendimento();
    }
}, 30000);