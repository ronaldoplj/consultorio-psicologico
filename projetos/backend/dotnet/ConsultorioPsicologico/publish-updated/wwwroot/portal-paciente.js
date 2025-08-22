// Estado global do portal
let portalState = {
    currentStep: 1,
    maxSteps: 5,
    pacienteId: null,
    token: null,
    dadosPaciente: {}
};

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    // Verificar se há token na URL
    const urlParams = new URLSearchParams(window.location.search);
    const tokenUrl = urlParams.get('token');
    const pidUrl = urlParams.get('pid');
    
    if (tokenUrl && pidUrl) {
        portalState.token = tokenUrl;
        portalState.pacienteId = parseInt(pidUrl);
    }

    updateProgressBar();
});

// Gerenciamento de etapas
function showStep(stepNumber) {
    // Ocultar todas as etapas
    document.querySelectorAll('.step').forEach(step => {
        step.classList.remove('active');
    });

    // Mostrar etapa atual
    document.getElementById(`step${stepNumber}`).classList.add('active');
    portalState.currentStep = stepNumber;
    updateProgressBar();
}

function updateProgressBar() {
    const progress = (portalState.currentStep / portalState.maxSteps) * 100;
    document.getElementById('progressFill').style.width = `${progress}%`;
}

function voltarEtapa() {
    if (portalState.currentStep > 1) {
        showStep(portalState.currentStep - 1);
    }
}

// Login do paciente
async function fazerLogin() {
    const cpf = document.getElementById('cpf').value.replace(/\D/g, '');
    const dataNascimento = document.getElementById('dataNascimento').value;

    if (!cpf || cpf.length !== 11) {
        showAlert('Por favor, digite um CPF válido com 11 dígitos.', 'danger');
        return;
    }

    if (!dataNascimento) {
        showAlert('Por favor, informe sua data de nascimento.', 'danger');
        return;
    }

    showLoading(true);

    try {
        const response = await fetch('/api/portal-paciente/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                CPF: cpf,
                DataNascimento: dataNascimento,
                TokenAcesso: portalState.token
            })
        });

        const data = await response.json();

        if (response.ok) {
            portalState.pacienteId = data.pacienteId;
            portalState.token = data.token;
            
            showAlert(`Bem-vindo(a), ${data.nomePaciente}!`, 'success');
            
            // Carregar dados pessoais
            await carregarDadosPessoais();
            showStep(2);
        } else {
            showAlert(data.message || 'Erro ao fazer login. Verifique seus dados.', 'danger');
        }
    } catch (error) {
        console.error('Erro no login:', error);
        showAlert('Erro de conexão. Tente novamente.', 'danger');
    } finally {
        showLoading(false);
    }
}

// Carregar dados pessoais
async function carregarDadosPessoais() {
    try {
        const response = await fetch(`/api/portal-paciente/dados-pessoais/${portalState.pacienteId}`);
        
        if (response.ok) {
            const dados = await response.json();
            
            // Preencher campos (backend retorna camelCase por padrão)
            document.getElementById('nome').value = dados.nome || '';
            document.getElementById('email').value = dados.email || '';
            document.getElementById('telefone').value = dados.telefone || '';
            document.getElementById('profissao').value = dados.profissao || '';
            document.getElementById('endereco').value = dados.endereco || '';
            document.getElementById('contatoEmergencia').value = dados.contatoEmergencia || '';
            document.getElementById('telefoneEmergencia').value = dados.telefoneEmergencia || '';
            
            portalState.dadosPaciente = dados;
        } else {
            console.error('Erro ao carregar dados:', response.status, response.statusText);
            const errorData = await response.text();
            console.error('Detalhes do erro:', errorData);
            showAlert('Erro ao carregar seus dados. Tente novamente.', 'danger');
        }
    } catch (error) {
        console.error('Erro ao carregar dados pessoais:', error);
        showAlert('Erro de conexão ao carregar dados. Verifique sua internet e tente novamente.', 'danger');
    }
}

// Salvar dados pessoais
async function salvarDadosPessoais() {
    const dados = {
        nome: document.getElementById('nome').value,
        email: document.getElementById('email').value,
        telefone: document.getElementById('telefone').value,
        profissao: document.getElementById('profissao').value,
        endereco: document.getElementById('endereco').value,
        contatoEmergencia: document.getElementById('contatoEmergencia').value,
        telefoneEmergencia: document.getElementById('telefoneEmergencia').value,
        receberLembretes: true,
        horasAntecedenciaLembrete: 24
    };

    // Validação básica
    if (!dados.nome || !dados.email || !dados.telefone) {
        showAlert('Por favor, preencha os campos obrigatórios (Nome, E-mail e Telefone).', 'danger');
        return;
    }

    if (!isValidEmail(dados.email)) {
        showAlert('Por favor, digite um e-mail válido.', 'danger');
        return;
    }

    showLoading(true);

    try {
        const response = await fetch(`/api/portal-paciente/dados-pessoais/${portalState.pacienteId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(dados)
        });

        if (response.ok) {
            portalState.dadosPaciente = { ...portalState.dadosPaciente, ...dados };
            showAlert('Dados pessoais salvos com sucesso!', 'success');
            
            // Carregar anamnese se já existir
            await carregarAnamnese();
            showStep(3);
        } else {
            const error = await response.json();
            showAlert(error.message || 'Erro ao salvar dados pessoais.', 'danger');
        }
    } catch (error) {
        console.error('Erro ao salvar dados pessoais:', error);
        showAlert('Erro de conexão. Tente novamente.', 'danger');
    } finally {
        showLoading(false);
    }
}

// Carregar anamnese
async function carregarAnamnese() {
    try {
        const response = await fetch(`/api/portal-paciente/anamnese/${portalState.pacienteId}`);
        
        if (response.ok) {
            const anamnese = await response.json();
            
            document.getElementById('queixaPrincipal').value = anamnese.queixaPrincipal || '';
            document.getElementById('sintomasAtuais').value = anamnese.sintomasAtuais || '';
            document.getElementById('medicamentosAtuais').value = anamnese.medicamentosAtuais || '';
            document.getElementById('historicoFamiliar').value = anamnese.historicoFamiliarBasico || '';
            document.getElementById('escalaDor').value = anamnese.escalaDor || 0;
            document.getElementById('expectativasConsulta').value = anamnese.expectativasConsulta || '';
            document.getElementById('informacoesAdicionais').value = anamnese.informacoesAdicionais || '';
            
            updateScaleValue(anamnese.escalaDor || 0);
        }
    } catch (error) {
        console.error('Erro ao carregar anamnese:', error);
    }
}

// Salvar anamnese
async function salvarAnamnese() {
    const anamnese = {
        queixaPrincipal: document.getElementById('queixaPrincipal').value,
        sintomasAtuais: document.getElementById('sintomasAtuais').value,
        medicamentosAtuais: document.getElementById('medicamentosAtuais').value,
        historicoFamiliarBasico: document.getElementById('historicoFamiliar').value,
        escalaDor: parseInt(document.getElementById('escalaDor').value),
        expectativasConsulta: document.getElementById('expectativasConsulta').value,
        informacoesAdicionais: document.getElementById('informacoesAdicionais').value
    };

    // Validação
    if (!anamnese.queixaPrincipal.trim()) {
        showAlert('Por favor, descreva o motivo principal da consulta.', 'danger');
        return;
    }

    showLoading(true);

    try {
        const response = await fetch(`/api/portal-paciente/anamnese/${portalState.pacienteId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(anamnese)
        });

        if (response.ok) {
            portalState.dadosPaciente.anamnese = anamnese;
            showAlert('Informações médicas salvas com sucesso!', 'success');
            
            // Montar resumo e ir para finalização
            montarResumo();
            showStep(4);
        } else {
            const error = await response.json();
            showAlert(error.message || 'Erro ao salvar informações médicas.', 'danger');
        }
    } catch (error) {
        console.error('Erro ao salvar anamnese:', error);
        showAlert('Erro de conexão. Tente novamente.', 'danger');
    } finally {
        showLoading(false);
    }
}

// Montar resumo
function montarResumo() {
    const summaryContent = document.getElementById('summaryContent');
    
    const dados = portalState.dadosPaciente;
    const queixaPrincipal = document.getElementById('queixaPrincipal').value;
    const escalaDor = document.getElementById('escalaDor').value;

    summaryContent.innerHTML = `
        <div class="summary-item">
            <strong>Nome:</strong>
            <span>${dados.nome}</span>
        </div>
        <div class="summary-item">
            <strong>E-mail:</strong>
            <span>${dados.email}</span>
        </div>
        <div class="summary-item">
            <strong>Telefone:</strong>
            <span>${dados.telefone}</span>
        </div>
        <div class="summary-item">
            <strong>Motivo da consulta:</strong>
            <span>${queixaPrincipal.substring(0, 100)}${queixaPrincipal.length > 100 ? '...' : ''}</span>
        </div>
        <div class="summary-item">
            <strong>Nível de dor/desconforto:</strong>
            <span>${escalaDor}/10</span>
        </div>
        ${dados.contatoEmergencia ? `
        <div class="summary-item">
            <strong>Contato de emergência:</strong>
            <span>${dados.contatoEmergencia}</span>
        </div>
        ` : ''}
    `;
}

// Finalizar preenchimento
async function finalizarPreenchimento() {
    // Salvar expectativas e informações adicionais
    const expectativas = document.getElementById('expectativasConsulta').value;
    const informacoesAdicionais = document.getElementById('informacoesAdicionais').value;

    // Atualizar anamnese com os dados finais
    const anamneseFinal = {
        ...portalState.dadosPaciente.anamnese,
        expectativasConsulta: expectativas,
        informacoesAdicionais: informacoesAdicionais
    };

    showLoading(true);

    try {
        // Salvar anamnese final
        const anamneseResponse = await fetch(`/api/portal-paciente/anamnese/${portalState.pacienteId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(anamneseFinal)
        });

        if (anamneseResponse.ok) {
            // Finalizar preenchimento
            const finalizarResponse = await fetch(`/api/portal-paciente/finalizar/${portalState.pacienteId}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (finalizarResponse.ok) {
                showStep(5);
                showAlert('Preenchimento concluído com sucesso! Nossa equipe foi notificada.', 'success');
            } else {
                const error = await finalizarResponse.json();
                showAlert(error.message || 'Erro ao finalizar preenchimento.', 'danger');
            }
        } else {
            showAlert('Erro ao salvar informações finais.', 'danger');
        }
    } catch (error) {
        console.error('Erro ao finalizar preenchimento:', error);
        showAlert('Erro de conexão. Tente novamente.', 'danger');
    } finally {
        showLoading(false);
    }
}

// Funções auxiliares
function updateScaleValue(value) {
    document.getElementById('scaleValue').textContent = value;
}

function showAlert(message, type) {
    const alerts = document.getElementById('alerts');
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.innerHTML = message;
    
    alerts.innerHTML = '';
    alerts.appendChild(alertDiv);
    
    // Auto-remover após 5 segundos se for sucesso
    if (type === 'success') {
        setTimeout(() => {
            alertDiv.remove();
        }, 5000);
    }
    
    // Scroll para o topo
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showLoading(show) {
    const loading = document.getElementById('loading');
    if (show) {
        loading.classList.add('show');
    } else {
        loading.classList.remove('show');
    }
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Formatação automática de CPF
document.getElementById('cpf').addEventListener('input', function(e) {
    let value = e.target.value.replace(/\D/g, '');
    e.target.value = value;
});

// Formatação automática de telefone
document.addEventListener('input', function(e) {
    if (e.target.type === 'tel') {
        let value = e.target.value.replace(/\D/g, '');
        if (value.length <= 11) {
            if (value.length <= 10) {
                value = value.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
            } else {
                value = value.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
            }
        }
        e.target.value = value;
    }
});