// Estado global da fila de atendimento
let filaState = {
    pacientes: [],
    pacienteAtual: null,
    filaAtiva: true,
    estatisticas: {
        totalFila: 0,
        totalAtendidos: 0,
        tempoMedio: 0,
        totalAusentes: 0
    },
    intervalos: {
        atualizacao: null,
        tempo: null
    }
};

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    // Inicializar sistema de notificações
    if (typeof SistemaNotificacoes !== 'undefined') {
        window.sistemaNotificacoes = new SistemaNotificacoes();
        inicializarNotificacoes();
    }

    carregarFilaInicial();
    iniciarAtualizacaoAutomatica();
    bindEvents();
});

function inicializarNotificacoes() {
    window.sistemaNotificacoes.info(
        'Sistema de fila de atendimento inicializado com sucesso!',
        '🏥 Fila de Atendimento'
    );
}

function bindEvents() {
    // Event listeners para controles
    document.getElementById('tipoAtendimento').addEventListener('change', filtrarFila);
    document.getElementById('medicoResponsavel').addEventListener('change', filtrarFila);
}

// Carregamento inicial da fila
async function carregarFilaInicial() {
    try {
        showLoading(true);
        
        // Simular dados da fila (substituir por API real)
        const dadosFila = await mockApiCarregarFila();
        
        filaState.pacientes = dadosFila.pacientes;
        filaState.estatisticas = dadosFila.estatisticas;
        
        renderizarFila();
        atualizarEstatisticas();
        
        showLoading(false);
        
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.sucesso(
                `${filaState.pacientes.length} pacientes na fila`,
                '📋 Fila Carregada'
            );
        }
    } catch (error) {
        console.error('Erro ao carregar fila:', error);
        showLoading(false);
        
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.erro(
                'Erro ao carregar a fila de atendimento',
                '❌ Erro de Conexão'
            );
        }
    }
}

// Mock API - substituir por chamadas reais
async function mockApiCarregarFila() {
    return new Promise(resolve => {
        setTimeout(() => {
            const pacientes = [
                {
                    id: 1,
                    nome: 'Maria Silva Santos',
                    chegada: new Date(Date.now() - 45 * 60000), // 45 min atrás
                    tipo: 'geral',
                    medico: 'dr-silva',
                    status: 'aguardando',
                    prioridade: 1,
                    observacoes: 'Primeira consulta'
                },
                {
                    id: 2,
                    nome: 'João Carlos Oliveira',
                    chegada: new Date(Date.now() - 30 * 60000), // 30 min atrás
                    tipo: 'retorno',
                    medico: 'dra-santos',
                    status: 'atendendo',
                    prioridade: 2,
                    observacoes: 'Retorno - exames'
                },
                {
                    id: 3,
                    nome: 'Ana Paula Costa',
                    chegada: new Date(Date.now() - 20 * 60000), // 20 min atrás
                    tipo: 'emergencia',
                    medico: 'dr-oliveira',
                    status: 'aguardando',
                    prioridade: 0, // Emergência tem prioridade 0
                    observacoes: 'Dor intensa'
                },
                {
                    id: 4,
                    nome: 'Pedro Henrique Lima',
                    chegada: new Date(Date.now() - 15 * 60000), // 15 min atrás
                    tipo: 'geral',
                    medico: 'dr-silva',
                    status: 'aguardando',
                    prioridade: 3,
                    observacoes: 'Check-up'
                }
            ];

            resolve({
                pacientes: pacientes.sort((a, b) => a.prioridade - b.prioridade),
                estatisticas: {
                    totalFila: 3,
                    totalAtendidos: 8,
                    tempoMedio: 25,
                    totalAusentes: 1
                }
            });
        }, 500);
    });
}

// Renderização da fila
function renderizarFila() {
    const container = document.getElementById('filaContainer');
    
    if (!filaState.pacientes.length) {
        container.innerHTML = `
            <div class="text-center p-4">
                <i class="fas fa-users fa-3x text-muted mb-3"></i>
                <h5>Nenhum paciente na fila</h5>
                <p class="text-muted">A fila está vazia no momento</p>
            </div>
        `;
        return;
    }

    let html = '';
    filaState.pacientes.forEach((paciente, index) => {
        const tempoEspera = calcularTempoEspera(paciente.chegada);
        const posicaoClass = paciente.status === 'atendendo' ? 'atendendo' : 
                           paciente.status === 'aguardando' ? 'aguardando' : '';
        
        html += `
            <div class="paciente-item" onclick="mostrarDetalhesPaciente(${paciente.id})">
                <div class="posicao-fila ${posicaoClass}">
                    ${paciente.status === 'atendendo' ? '●' : index + 1}
                </div>
                <div class="paciente-info">
                    <div class="paciente-nome">${paciente.nome}</div>
                    <div class="paciente-detalhes">
                        <i class="fas fa-clock"></i> ${tempoEspera}
                        <span class="ms-2"><i class="fas fa-user-md"></i> ${getNomeMedico(paciente.medico)}</span>
                        <span class="ms-2"><i class="fas fa-tag"></i> ${getTipoConsulta(paciente.tipo)}</span>
                        ${paciente.observacoes ? `<span class="ms-2"><i class="fas fa-comment"></i> ${paciente.observacoes}</span>` : ''}
                    </div>
                </div>
                <div class="actions">
                    <span class="status-badge status-${paciente.status}">${getStatusLabel(paciente.status)}</span>
                    <div class="tempo-espera">${tempoEspera}</div>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

// Funções auxiliares
function calcularTempoEspera(chegada) {
    const agora = new Date();
    const diffMs = agora - chegada;
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 60) {
        return `${diffMins}min`;
    } else {
        const horas = Math.floor(diffMins / 60);
        const mins = diffMins % 60;
        return `${horas}h ${mins}min`;
    }
}

function getNomeMedico(codigo) {
    const medicos = {
        'dr-silva': 'Dr. Silva',
        'dra-santos': 'Dra. Santos',
        'dr-oliveira': 'Dr. Oliveira'
    };
    return medicos[codigo] || codigo;
}

function getTipoConsulta(tipo) {
    const tipos = {
        'geral': 'Consulta Geral',
        'retorno': 'Retorno',
        'emergencia': 'Emergência'
    };
    return tipos[tipo] || tipo;
}

function getStatusLabel(status) {
    const labels = {
        'aguardando': 'Aguardando',
        'atendendo': 'Em Atendimento',
        'concluido': 'Concluído',
        'ausente': 'Ausente'
    };
    return labels[status] || status;
}

// Atualização de estatísticas
function atualizarEstatisticas() {
    document.getElementById('totalFila').textContent = filaState.estatisticas.totalFila;
    document.getElementById('totalAtendidos').textContent = filaState.estatisticas.totalAtendidos;
    document.getElementById('tempoMedio').textContent = `${filaState.estatisticas.tempoMedio}min`;
    document.getElementById('totalAusentes').textContent = filaState.estatisticas.totalAusentes;
}

// Gerenciamento da fila
async function chamarProximo() {
    try {
        const proximoPaciente = filaState.pacientes.find(p => p.status === 'aguardando');
        
        if (!proximoPaciente) {
            if (window.sistemaNotificacoes) {
                window.sistemaNotificacoes.aviso(
                    'Não há pacientes aguardando na fila',
                    '⚠️ Fila Vazia'
                );
            }
            return;
        }

        // Finalizar atendimento atual se houver
        const pacienteAtual = filaState.pacientes.find(p => p.status === 'atendendo');
        if (pacienteAtual) {
            pacienteAtual.status = 'concluido';
            filaState.estatisticas.totalAtendidos++;
        }

        // Iniciar novo atendimento
        proximoPaciente.status = 'atendendo';
        filaState.pacienteAtual = proximoPaciente;
        
        // Atualizar painel de chamada
        mostrarPainelChamada(proximoPaciente);
        
        renderizarFila();
        atualizarEstatisticas();
        
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.sucesso(
                `${proximoPaciente.nome} foi chamado para atendimento`,
                '📢 Paciente Chamado'
            );
        }

        // Simular chamada por som (implementar integração com sistema de som)
        reproduzirChamada(proximoPaciente.nome);
        
    } catch (error) {
        console.error('Erro ao chamar próximo paciente:', error);
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.erro(
                'Erro ao chamar próximo paciente',
                '❌ Erro'
            );
        }
    }
}

function mostrarPainelChamada(paciente) {
    const painel = document.getElementById('painelChamada');
    const nomePaciente = document.getElementById('pacienteChamado');
    const tempoAtendimento = document.getElementById('tempoAtendimento');
    
    nomePaciente.textContent = paciente.nome;
    tempoAtendimento.textContent = `Iniciado às ${new Date().toLocaleTimeString()}`;
    painel.style.display = 'block';
    
    // Iniciar contador de tempo
    iniciarContadorAtendimento();
}

function iniciarContadorAtendimento() {
    if (filaState.intervalos.tempo) {
        clearInterval(filaState.intervalos.tempo);
    }
    
    const inicioAtendimento = new Date();
    
    filaState.intervalos.tempo = setInterval(() => {
        const agora = new Date();
        const tempoDecorrido = Math.floor((agora - inicioAtendimento) / 60000);
        
        document.getElementById('tempoAtendimento').textContent = 
            `Em atendimento há ${tempoDecorrido} minutos`;
    }, 60000); // Atualizar a cada minuto
}

function reproduzirChamada(nomePaciente) {
    // Implementar integração com sistema de som
    // Por enquanto, usar notificação desktop
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Chamada de Paciente', {
            body: `${nomePaciente}, favor dirigir-se ao consultório`,
            icon: '/favicon.ico'
        });
    }
    
    // Som de notificação simples
    const audio = new Audio('data:audio/wav;base64,UklGRjIAAABXQVZFZm10IBIAAAABAAEAQB8AAEAfAAABAAgAZGF0YQ4AAAABAAEAAgACAAMAAwAEAAQA');
    audio.play().catch(() => {}); // Ignorar erros de autoplay
}

// Detalhes do paciente
function mostrarDetalhesPaciente(pacienteId) {
    const paciente = filaState.pacientes.find(p => p.id === pacienteId);
    if (!paciente) return;
    
    const modalContent = document.getElementById('modalPacienteContent');
    modalContent.innerHTML = `
        <div class="row">
            <div class="col-md-6">
                <h6>Informações Pessoais</h6>
                <p><strong>Nome:</strong> ${paciente.nome}</p>
                <p><strong>Chegada:</strong> ${paciente.chegada.toLocaleTimeString()}</p>
                <p><strong>Tempo de Espera:</strong> ${calcularTempoEspera(paciente.chegada)}</p>
            </div>
            <div class="col-md-6">
                <h6>Consulta</h6>
                <p><strong>Tipo:</strong> ${getTipoConsulta(paciente.tipo)}</p>
                <p><strong>Médico:</strong> ${getNomeMedico(paciente.medico)}</p>
                <p><strong>Status:</strong> <span class="status-badge status-${paciente.status}">${getStatusLabel(paciente.status)}</span></p>
            </div>
        </div>
        ${paciente.observacoes ? `<div class="mt-3"><h6>Observações</h6><p>${paciente.observacoes}</p></div>` : ''}
    `;
    
    // Armazenar ID para ações
    modalContent.dataset.pacienteId = pacienteId;
    
    // Mostrar modal
    new bootstrap.Modal(document.getElementById('modalPaciente')).show();
}

function iniciarAtendimento() {
    const modalContent = document.getElementById('modalPacienteContent');
    const pacienteId = parseInt(modalContent.dataset.pacienteId);
    const paciente = filaState.pacientes.find(p => p.id === pacienteId);
    
    if (paciente && paciente.status === 'aguardando') {
        // Finalizar atendimento atual
        const pacienteAtual = filaState.pacientes.find(p => p.status === 'atendendo');
        if (pacienteAtual) {
            pacienteAtual.status = 'concluido';
        }
        
        // Iniciar novo atendimento
        paciente.status = 'atendendo';
        filaState.pacienteAtual = paciente;
        
        mostrarPainelChamada(paciente);
        renderizarFila();
        
        // Fechar modal
        bootstrap.Modal.getInstance(document.getElementById('modalPaciente')).hide();
        
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.sucesso(
                `Atendimento de ${paciente.nome} iniciado`,
                '🏥 Atendimento'
            );
        }
    }
}

// Controles da fila
function pausarFila() {
    filaState.filaAtiva = !filaState.filaAtiva;
    const btn = event.target;
    
    if (filaState.filaAtiva) {
        btn.innerHTML = '<i class="fas fa-pause"></i> Pausar Fila';
        btn.className = 'btn btn-warning';
        
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.info('Fila reativada', '▶️ Fila Ativa');
        }
    } else {
        btn.innerHTML = '<i class="fas fa-play"></i> Reativar Fila';
        btn.className = 'btn btn-success';
        
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.aviso('Fila pausada', '⏸️ Fila Pausada');
        }
    }
}

function reorganizarFila() {
    // Reorganizar por prioridade e tempo de chegada
    filaState.pacientes.sort((a, b) => {
        // Primeiro por prioridade (menor número = maior prioridade)
        if (a.prioridade !== b.prioridade) {
            return a.prioridade - b.prioridade;
        }
        // Depois por tempo de chegada
        return a.chegada - b.chegada;
    });
    
    renderizarFila();
    
    if (window.sistemaNotificacoes) {
        window.sistemaNotificacoes.sucesso(
            'Fila reorganizada por prioridade e tempo de chegada',
            '🔄 Fila Reorganizada'
        );
    }
}

function filtrarFila() {
    const tipoSelecionado = document.getElementById('tipoAtendimento').value;
    const medicoSelecionado = document.getElementById('medicoResponsavel').value;
    
    // Implementar filtros (por enquanto apenas renderizar)
    renderizarFila();
}

// Atualização automática
function iniciarAtualizacaoAutomatica() {
    filaState.intervalos.atualizacao = setInterval(() => {
        if (filaState.filaAtiva) {
            atualizarFila();
        }
    }, 30000); // Atualizar a cada 30 segundos
}

async function atualizarFila() {
    try {
        // Simular atualização da API
        const dadosAtualizados = await mockApiCarregarFila();
        
        // Manter estados atuais de atendimento
        dadosAtualizados.pacientes.forEach(pacienteNovo => {
            const pacienteExistente = filaState.pacientes.find(p => p.id === pacienteNovo.id);
            if (pacienteExistente && pacienteExistente.status === 'atendendo') {
                pacienteNovo.status = 'atendendo';
            }
        });
        
        filaState.pacientes = dadosAtualizados.pacientes;
        filaState.estatisticas = dadosAtualizados.estatisticas;
        
        renderizarFila();
        atualizarEstatisticas();
        
    } catch (error) {
        console.error('Erro na atualização automática:', error);
    }
}

// Utilitários
function showLoading(show) {
    const container = document.getElementById('filaContainer');
    if (show) {
        container.innerHTML = `
            <div class="text-center p-4">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Carregando...</span>
                </div>
                <p class="mt-2">Carregando fila de atendimento...</p>
            </div>
        `;
    }
}

// Cleanup ao sair da página
window.addEventListener('beforeunload', function() {
    if (filaState.intervalos.atualizacao) {
        clearInterval(filaState.intervalos.atualizacao);
    }
    if (filaState.intervalos.tempo) {
        clearInterval(filaState.intervalos.tempo);
    }
});