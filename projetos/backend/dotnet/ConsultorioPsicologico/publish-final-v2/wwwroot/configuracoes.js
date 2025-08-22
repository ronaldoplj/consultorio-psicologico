// Estado global das configurações
let configState = {
    configuracoes: {},
    alteracoesPendentes: false,
    dadosOriginais: {}
};

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    // Inicializar sistema de notificações
    if (typeof SistemaNotificacoes !== 'undefined') {
        window.sistemaNotificacoes = new SistemaNotificacoes();
        inicializarNotificacoes();
    }

    carregarConfiguracoes();
    configurarEventListeners();
    carregarDadosDinamicos();
});

function inicializarNotificacoes() {
    window.sistemaNotificacoes.info(
        'Sistema de configurações carregado com sucesso!',
        '⚙️ Configurações'
    );
}

function configurarEventListeners() {
    // Monitorar mudanças em todos os campos
    const campos = document.querySelectorAll('input, select, textarea');
    campos.forEach(campo => {
        campo.addEventListener('change', marcarAlteracoes);
        campo.addEventListener('input', marcarAlteracoes);
    });

    // Event listeners específicos
    document.getElementById('logoClinica').addEventListener('change', previewLogo);
    document.getElementById('favicon').addEventListener('change', previewFavicon);
    
    // Listeners para switches
    document.querySelectorAll('.form-check-input[type="checkbox"]').forEach(checkbox => {
        checkbox.addEventListener('change', marcarAlteracoes);
    });
}

function marcarAlteracoes() {
    configState.alteracoesPendentes = true;
    document.getElementById('btnSalvar').style.display = 'block';
}

// Carregamento de configurações
async function carregarConfiguracoes() {
    try {
        const configuracoes = await mockApiCarregarConfiguracoes();
        configState.configuracoes = configuracoes;
        configState.dadosOriginais = JSON.parse(JSON.stringify(configuracoes));
        
        preencherFormularios(configuracoes);
        
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.sucesso(
                'Configurações carregadas com sucesso',
                '✅ Carregamento'
            );
        }
    } catch (error) {
        console.error('Erro ao carregar configurações:', error);
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.erro(
                'Erro ao carregar configurações',
                '❌ Erro'
            );
        }
    }
}

// Mock API - substituir por dados reais
async function mockApiCarregarConfiguracoes() {
    return new Promise(resolve => {
        setTimeout(() => {
            resolve({
                geral: {
                    nomeClinica: 'Consultório Médico Dr. Silva',
                    cnpj: '12.345.678/0001-90',
                    telefoneClinica: '(11) 99999-9999',
                    emailClinica: 'contato@consultorio.com.br',
                    enderecoClinica: 'Rua das Flores, 123\nBairro Jardim\nSão Paulo - SP\nCEP: 01234-567',
                    valorConsultaPadrao: 150.00,
                    aceitarCartao: true,
                    aceitarPix: true
                },
                horarios: {
                    segunda: { ativo: true, abertura: '08:00', fechamento: '18:00' },
                    terca: { ativo: true, abertura: '08:00', fechamento: '18:00' },
                    quarta: { ativo: true, abertura: '08:00', fechamento: '18:00' },
                    quinta: { ativo: true, abertura: '08:00', fechamento: '18:00' },
                    sexta: { ativo: true, abertura: '08:00', fechamento: '17:00' },
                    sabado: { ativo: false, abertura: '08:00', fechamento: '12:00' },
                    domingo: { ativo: false, abertura: '08:00', fechamento: '12:00' }
                },
                aparencia: {
                    temaSistema: 'claro',
                    corPrincipal: '#007bff',
                    corSecundaria: '#6c757d'
                },
                notificacoes: {
                    notifDesktop: true,
                    somNotificacao: true,
                    emailLembretes: true,
                    smsConfirmacao: false,
                    tempoLembrete: 30,
                    duracaoNotificacao: 5000
                },
                backup: {
                    backupAutomatico: true,
                    frequenciaBackup: 'diario',
                    horarioBackup: '03:00'
                },
                seguranca: {
                    autenticacao2FA: false,
                    tempoSessao: 60,
                    politicaSenhas: 'media',
                    logAuditoria: true
                }
            });
        }, 500);
    });
}

function preencherFormularios(config) {
    // Preencher campos gerais
    document.getElementById('nomeClinica').value = config.geral.nomeClinica || '';
    document.getElementById('cnpj').value = config.geral.cnpj || '';
    document.getElementById('telefoneClinica').value = config.geral.telefoneClinica || '';
    document.getElementById('emailClinica').value = config.geral.emailClinica || '';
    document.getElementById('enderecoClinica').value = config.geral.enderecoClinica || '';
    document.getElementById('valorConsultaPadrao').value = config.geral.valorConsultaPadrao || 0;
    document.getElementById('aceitarCartao').checked = config.geral.aceitarCartao || false;
    document.getElementById('aceitarPix').checked = config.geral.aceitarPix || false;

    // Preencher aparência
    document.getElementById('temaSistema').value = config.aparencia.temaSistema || 'claro';
    document.getElementById('corPrincipal').value = config.aparencia.corPrincipal || '#007bff';
    document.getElementById('corSecundaria').value = config.aparencia.corSecundaria || '#6c757d';

    // Preencher notificações
    document.getElementById('notifDesktop').checked = config.notificacoes.notifDesktop || false;
    document.getElementById('somNotificacao').checked = config.notificacoes.somNotificacao || false;
    document.getElementById('emailLembretes').checked = config.notificacoes.emailLembretes || false;
    document.getElementById('smsConfirmacao').checked = config.notificacoes.smsConfirmacao || false;
    document.getElementById('tempoLembrete').value = config.notificacoes.tempoLembrete || 30;
    document.getElementById('duracaoNotificacao').value = config.notificacoes.duracaoNotificacao || 5000;

    // Preencher backup
    document.getElementById('backupAutomatico').checked = config.backup.backupAutomatico || false;
    document.getElementById('frequenciaBackup').value = config.backup.frequenciaBackup || 'diario';
    document.getElementById('horarioBackup').value = config.backup.horarioBackup || '03:00';

    // Preencher segurança
    document.getElementById('autenticacao2FA').checked = config.seguranca.autenticacao2FA || false;
    document.getElementById('tempoSessao').value = config.seguranca.tempoSessao || 60;
    document.getElementById('politicaSenhas').value = config.seguranca.politicaSenhas || 'media';
    document.getElementById('logAuditoria').checked = config.seguranca.logAuditoria || false;

    // Preencher horários de funcionamento
    preencherHorariosFuncionamento(config.horarios);
}

function preencherHorariosFuncionamento(horarios) {
    const container = document.getElementById('horariosFuncionamento');
    const diasSemana = [
        { key: 'segunda', nome: 'Segunda-feira' },
        { key: 'terca', nome: 'Terça-feira' },
        { key: 'quarta', nome: 'Quarta-feira' },
        { key: 'quinta', nome: 'Quinta-feira' },
        { key: 'sexta', nome: 'Sexta-feira' },
        { key: 'sabado', nome: 'Sábado' },
        { key: 'domingo', nome: 'Domingo' }
    ];

    let html = '';
    diasSemana.forEach(dia => {
        const config = horarios[dia.key] || { ativo: false, abertura: '08:00', fechamento: '18:00' };
        html += `
            <div class="row mb-2 align-items-center">
                <div class="col-md-4">
                    <label class="form-label">${dia.nome}</label>
                </div>
                <div class="col-md-3">
                    <input type="time" class="form-control" id="abertura_${dia.key}" value="${config.abertura}" ${!config.ativo ? 'disabled' : ''}>
                </div>
                <div class="col-md-3">
                    <input type="time" class="form-control" id="fechamento_${dia.key}" value="${config.fechamento}" ${!config.ativo ? 'disabled' : ''}>
                </div>
                <div class="col-md-2">
                    <div class="form-check form-switch">
                        <input class="form-check-input" type="checkbox" id="ativo_${dia.key}" ${config.ativo ? 'checked' : ''} onchange="toggleHorario('${dia.key}')">
                    </div>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

function toggleHorario(dia) {
    const ativo = document.getElementById(`ativo_${dia}`).checked;
    document.getElementById(`abertura_${dia}`).disabled = !ativo;
    document.getElementById(`fechamento_${dia}`).disabled = !ativo;
    marcarAlteracoes();
}

// Carregamento de dados dinâmicos
function carregarDadosDinamicos() {
    carregarUsuarios();
    carregarIntegracoes();
    carregarHistoricoBackups();
}

function carregarUsuarios() {
    const tbody = document.getElementById('tabelaUsuarios');
    
    // Mock data - substituir por API real
    const usuarios = [
        {
            nome: 'Dr. João Silva',
            email: 'dr.silva@consultorio.com.br',
            tipo: 'Médico',
            status: 'Ativo',
            ultimoAcesso: '2024-01-15 14:30'
        },
        {
            nome: 'Maria Santos',
            email: 'maria@consultorio.com.br',
            tipo: 'Recepcionista',
            status: 'Ativo',
            ultimoAcesso: '2024-01-15 16:45'
        },
        {
            nome: 'Admin Sistema',
            email: 'admin@consultorio.com.br',
            tipo: 'Administrador',
            status: 'Ativo',
            ultimoAcesso: '2024-01-15 09:15'
        }
    ];

    let html = '';
    usuarios.forEach((usuario, index) => {
        const statusClass = usuario.status === 'Ativo' ? 'success' : 'danger';
        html += `
            <tr>
                <td>${usuario.nome}</td>
                <td>${usuario.email}</td>
                <td>${usuario.tipo}</td>
                <td><span class="badge bg-${statusClass}">${usuario.status}</span></td>
                <td>${new Date(usuario.ultimoAcesso).toLocaleString('pt-BR')}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="editarUsuario(${index})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="excluirUsuario(${index})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

function carregarIntegracoes() {
    const container = document.getElementById('integracoesContainer');
    
    // Mock data - substituir por API real
    const integracoes = [
        {
            nome: 'Google Calendar',
            descricao: 'Sincronizar agendamentos com o Google Calendar',
            logo: '📅',
            status: 'Conectado',
            ativo: true
        },
        {
            nome: 'WhatsApp Business',
            descricao: 'Enviar lembretes e confirmações via WhatsApp',
            logo: '💬',
            status: 'Desconectado',
            ativo: false
        },
        {
            nome: 'Mercado Pago',
            descricao: 'Processamento de pagamentos online',
            logo: '💳',
            status: 'Conectado',
            ativo: true
        },
        {
            nome: 'Sistema CFM',
            descricao: 'Validação de registro médico',
            logo: '🏥',
            status: 'Desconectado',
            ativo: false
        }
    ];

    let html = '';
    integracoes.forEach((integracao, index) => {
        const statusClass = integracao.status === 'Conectado' ? 'online' : 'offline';
        const cardClass = integracao.ativo ? 'active' : '';
        
        html += `
            <div class="integration-card ${cardClass}">
                <div class="d-flex align-items-center">
                    <div class="integration-logo">
                        ${integracao.logo}
                    </div>
                    <div class="flex-grow-1 ms-3">
                        <h6 class="mb-1">${integracao.nome}</h6>
                        <p class="mb-0 text-muted">${integracao.descricao}</p>
                    </div>
                    <div class="text-end">
                        <div class="mb-2">
                            <span class="status-indicator status-${statusClass}"></span>
                            ${integracao.status}
                        </div>
                        <div class="form-check form-switch">
                            <input class="form-check-input" type="checkbox" ${integracao.ativo ? 'checked' : ''} onchange="toggleIntegracao(${index})">
                        </div>
                    </div>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

function carregarHistoricoBackups() {
    const container = document.getElementById('historicoBackups');
    
    // Mock data - substituir por API real
    const backups = [
        {
            data: '2024-01-15 03:00:00',
            tamanho: '45.2 MB',
            status: 'Sucesso',
            tipo: 'Automático'
        },
        {
            data: '2024-01-14 03:00:00',
            tamanho: '44.8 MB',
            status: 'Sucesso',
            tipo: 'Automático'
        },
        {
            data: '2024-01-13 15:30:00',
            tamanho: '44.5 MB',
            status: 'Sucesso',
            tipo: 'Manual'
        },
        {
            data: '2024-01-13 03:00:00',
            tamanho: '0 MB',
            status: 'Erro',
            tipo: 'Automático'
        }
    ];

    let html = '';
    backups.forEach((backup, index) => {
        const statusClass = {
            'Sucesso': 'success',
            'Erro': 'danger',
            'Em andamento': 'warning'
        }[backup.status] || 'secondary';

        html += `
            <div class="backup-item">
                <div class="backup-info">
                    <div class="backup-date">${new Date(backup.data).toLocaleString('pt-BR')}</div>
                    <div class="backup-size">${backup.tamanho} - ${backup.tipo}</div>
                </div>
                <div>
                    <span class="badge bg-${statusClass} me-2">${backup.status}</span>
                    ${backup.status === 'Sucesso' ? `
                        <button class="btn btn-sm btn-outline-primary me-1" onclick="downloadBackup(${index})">
                            <i class="fas fa-download"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-warning" onclick="restaurarBackup(${index})">
                            <i class="fas fa-undo"></i>
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

// Funções de ação
function toggleIntegracao(index) {
    marcarAlteracoes();
    
    if (window.sistemaNotificacoes) {
        window.sistemaNotificacoes.info(
            'Configuração de integração alterada',
            '🔌 Integração'
        );
    }
}

function criarUsuario() {
    const nome = document.getElementById('novoUsuarioNome').value;
    const email = document.getElementById('novoUsuarioEmail').value;
    const tipo = document.getElementById('novoUsuarioTipo').value;
    const senha = document.getElementById('novoUsuarioSenha').value;

    if (!nome || !email || !senha) {
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.erro('Preencha todos os campos obrigatórios', '❌ Campos Obrigatórios');
        }
        return;
    }

    // Simular criação do usuário
    setTimeout(() => {
        // Fechar modal
        bootstrap.Modal.getInstance(document.getElementById('modalNovoUsuario')).hide();
        
        // Limpar campos
        document.getElementById('novoUsuarioNome').value = '';
        document.getElementById('novoUsuarioEmail').value = '';
        document.getElementById('novoUsuarioSenha').value = '';
        
        // Recarregar lista de usuários
        carregarUsuarios();
        
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.sucesso(
                `Usuário ${nome} criado com sucesso`,
                '👤 Novo Usuário'
            );
        }
    }, 500);
}

function editarUsuario(index) {
    if (window.sistemaNotificacoes) {
        window.sistemaNotificacoes.info('Função de edição em desenvolvimento', 'ℹ️ Em Desenvolvimento');
    }
}

function excluirUsuario(index) {
    if (confirm('Tem certeza que deseja excluir este usuário?')) {
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.sucesso('Usuário excluído com sucesso', '🗑️ Usuário Excluído');
        }
        carregarUsuarios();
    }
}

function criarBackupManual() {
    if (window.sistemaNotificacoes) {
        window.sistemaNotificacoes.info('Iniciando backup manual...', '💾 Backup');
    }
    
    // Simular backup
    setTimeout(() => {
        carregarHistoricoBackups();
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.sucesso('Backup manual criado com sucesso', '✅ Backup Concluído');
        }
    }, 3000);
}

function downloadBackup(index) {
    if (window.sistemaNotificacoes) {
        window.sistemaNotificacoes.info('Iniciando download do backup...', '⬇️ Download');
    }
}

function restaurarBackup(index) {
    if (confirm('Tem certeza que deseja restaurar este backup? Esta ação não pode ser desfeita.')) {
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.aviso('Restauração iniciada. O sistema será reiniciado.', '🔄 Restauração');
        }
    }
}

// Preview de arquivos
function previewLogo(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            // Implementar preview da logo
            marcarAlteracoes();
        };
        reader.readAsDataURL(file);
    }
}

function previewFavicon(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            // Implementar preview do favicon
            marcarAlteracoes();
        };
        reader.readAsDataURL(file);
    }
}

// Salvar configurações
async function salvarConfiguracoes() {
    try {
        // Coletar todas as configurações do formulário
        const configuracoes = coletarConfiguracoes();
        
        // Simular salvamento
        await mockApiSalvarConfiguracoes(configuracoes);
        
        configState.configuracoes = configuracoes;
        configState.alteracoesPendentes = false;
        document.getElementById('btnSalvar').style.display = 'none';
        
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.sucesso(
                'Configurações salvas com sucesso!',
                '💾 Configurações Salvas'
            );
        }
        
        // Aplicar mudanças visuais se necessário
        aplicarMudancasVisuais(configuracoes);
        
    } catch (error) {
        console.error('Erro ao salvar configurações:', error);
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.erro(
                'Erro ao salvar configurações',
                '❌ Erro de Salvamento'
            );
        }
    }
}

function coletarConfiguracoes() {
    return {
        geral: {
            nomeClinica: document.getElementById('nomeClinica').value,
            cnpj: document.getElementById('cnpj').value,
            telefoneClinica: document.getElementById('telefoneClinica').value,
            emailClinica: document.getElementById('emailClinica').value,
            enderecoClinica: document.getElementById('enderecoClinica').value,
            valorConsultaPadrao: parseFloat(document.getElementById('valorConsultaPadrao').value),
            aceitarCartao: document.getElementById('aceitarCartao').checked,
            aceitarPix: document.getElementById('aceitarPix').checked
        },
        aparencia: {
            temaSistema: document.getElementById('temaSistema').value,
            corPrincipal: document.getElementById('corPrincipal').value,
            corSecundaria: document.getElementById('corSecundaria').value
        },
        notificacoes: {
            notifDesktop: document.getElementById('notifDesktop').checked,
            somNotificacao: document.getElementById('somNotificacao').checked,
            emailLembretes: document.getElementById('emailLembretes').checked,
            smsConfirmacao: document.getElementById('smsConfirmacao').checked,
            tempoLembrete: parseInt(document.getElementById('tempoLembrete').value),
            duracaoNotificacao: parseInt(document.getElementById('duracaoNotificacao').value)
        },
        backup: {
            backupAutomatico: document.getElementById('backupAutomatico').checked,
            frequenciaBackup: document.getElementById('frequenciaBackup').value,
            horarioBackup: document.getElementById('horarioBackup').value
        },
        seguranca: {
            autenticacao2FA: document.getElementById('autenticacao2FA').checked,
            tempoSessao: parseInt(document.getElementById('tempoSessao').value),
            politicaSenhas: document.getElementById('politicaSenhas').value,
            logAuditoria: document.getElementById('logAuditoria').checked
        }
    };
}

async function mockApiSalvarConfiguracoes(configuracoes) {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            // Simular sucesso/erro
            if (Math.random() > 0.1) { // 90% chance de sucesso
                resolve();
            } else {
                reject(new Error('Erro simulado'));
            }
        }, 1000);
    });
}

function aplicarMudancasVisuais(configuracoes) {
    // Aplicar tema
    if (configuracoes.aparencia.temaSistema === 'escuro') {
        document.body.classList.add('theme-dark');
    } else {
        document.body.classList.remove('theme-dark');
    }
    
    // Aplicar cores (implementar CSS customizado)
    document.documentElement.style.setProperty('--primary-color', configuracoes.aparencia.corPrincipal);
    document.documentElement.style.setProperty('--secondary-color', configuracoes.aparencia.corSecundaria);
}

// Confirmação antes de sair
window.addEventListener('beforeunload', function(e) {
    if (configState.alteracoesPendentes) {
        e.preventDefault();
        e.returnValue = 'Você tem alterações não salvas. Deseja realmente sair?';
        return e.returnValue;
    }
});