// Estado global do check-in
let checkinState = {
    currentSection: 'search',
    selectedAppointment: null,
    appointments: [],
    queueInfo: null
};

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    updateTimeDisplay();
    setInterval(updateTimeDisplay, 1000);
    
    // Auto-formatar campos
    setupInputFormatting();
    
    // Verificar se há agendamento selecionado via URL
    const urlParams = new URLSearchParams(window.location.search);
    const agendamentoId = urlParams.get('agendamento');
    
    if (agendamentoId) {
        confirmarCheckinDireto(parseInt(agendamentoId));
    }
});

// Exibir horário atual
function updateTimeDisplay() {
    const now = new Date();
    const timeString = now.toLocaleString('pt-BR', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    
    document.getElementById('timeDisplay').textContent = timeString;
}

// Navegação entre seções
function showSection(sectionName) {
    document.querySelectorAll('.checkin-section').forEach(section => {
        section.classList.remove('active');
    });
    
    document.getElementById(sectionName + 'Section').classList.add('active');
    checkinState.currentSection = sectionName;
}

// Buscar agendamentos do paciente
async function buscarAgendamentos() {
    const cpf = document.getElementById('searchCpf').value.replace(/\D/g, '');
    const telefone = document.getElementById('searchPhone').value.replace(/\D/g, '');

    // Validação
    if (!cpf && !telefone) {
        showAlert('Por favor, informe seu CPF ou telefone.', 'danger');
        return;
    }

    if (cpf && cpf.length !== 11) {
        showAlert('CPF deve ter 11 dígitos.', 'danger');
        return;
    }

    showLoading(true);

    try {
        const params = new URLSearchParams();
        if (cpf) params.append('cpf', cpf);
        if (telefone) params.append('telefone', telefone);
        params.append('dataHoje', new Date().toISOString().split('T')[0]);

        const response = await fetch(`/api/agendamento/checkin/buscar?${params}`);
        const data = await response.json();

        if (response.ok && data.length > 0) {
            checkinState.appointments = data;
            mostrarAgendamentos(data);
        } else {
            showAlert('Nenhum agendamento encontrado para hoje com esses dados.', 'info');
            document.getElementById('appointmentsList').style.display = 'none';
        }
    } catch (error) {
        console.error('Erro ao buscar agendamentos:', error);
        showAlert('Erro ao buscar agendamentos. Tente novamente.', 'danger');
    } finally {
        showLoading(false);
    }
}

// Mostrar lista de agendamentos
function mostrarAgendamentos(appointments) {
    const container = document.getElementById('appointmentsContainer');
    const appointmentsList = document.getElementById('appointmentsList');
    
    container.innerHTML = '';

    appointments.forEach(appointment => {
        const appointmentCard = document.createElement('div');
        appointmentCard.className = 'patient-card';
        appointmentCard.onclick = () => selecionarAgendamento(appointment);
        
        const dataHora = new Date(appointment.dataHora);
        const horario = dataHora.toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit'
        });

        appointmentCard.innerHTML = `
            <div class="patient-info">
                <div class="patient-details">
                    <h3>${appointment.paciente.nome}</h3>
                    <p>📋 Consulta: ${appointment.observacoes || 'Consulta psicológica'}</p>
                    <p>👨‍⚕️ Dr. ${appointment.psicologo?.nome || 'Clayton'}</p>
                    <span class="status-badge status-${getStatusClass(appointment.status)}">
                        ${getStatusText(appointment.status)}
                    </span>
                </div>
                <div class="appointment-time">
                    ${horario}
                </div>
            </div>
        `;

        container.appendChild(appointmentCard);
    });

    appointmentsList.style.display = 'block';
}

// Selecionar agendamento para check-in
function selecionarAgendamento(appointment) {
    // Remover seleção anterior
    document.querySelectorAll('.patient-card').forEach(card => {
        card.classList.remove('selected');
    });

    // Selecionar atual
    event.currentTarget.classList.add('selected');
    checkinState.selectedAppointment = appointment;

    // Confirmar check-in após 1 segundo
    setTimeout(() => {
        confirmarCheckin();
    }, 1000);
}

// Confirmar check-in
async function confirmarCheckin() {
    if (!checkinState.selectedAppointment) {
        showAlert('Nenhum agendamento selecionado.', 'danger');
        return;
    }

    showLoading(true);

    try {
        const response = await fetch(`/api/agendamento/${checkinState.selectedAppointment.id}/checkin`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                horarioChegada: new Date().toISOString()
            })
        });

        const data = await response.json();

        if (response.ok) {
            // Atualizar informações do paciente
            mostrarConfirmacao(data);
            
            // Buscar posição na fila
            await buscarPosicaoFila();
            
            showSection('confirmation');
            showAlert('Check-in realizado com sucesso!', 'success');
        } else {
            showAlert(data.message || 'Erro ao realizar check-in.', 'danger');
        }
    } catch (error) {
        console.error('Erro no check-in:', error);
        showAlert('Erro de conexão. Tente novamente.', 'danger');
    } finally {
        showLoading(false);
    }
}

// Check-in direto via URL
async function confirmarCheckinDireto(agendamentoId) {
    showLoading(true);

    try {
        const response = await fetch(`/api/agendamento/${agendamentoId}`);
        const appointment = await response.json();

        if (response.ok) {
            checkinState.selectedAppointment = appointment;
            await confirmarCheckin();
        } else {
            showAlert('Agendamento não encontrado.', 'danger');
        }
    } catch (error) {
        console.error('Erro ao buscar agendamento:', error);
        showAlert('Erro ao carregar agendamento.', 'danger');
    } finally {
        showLoading(false);
    }
}

// Mostrar confirmação do check-in
function mostrarConfirmacao(data) {
    const patientInfoCard = document.getElementById('patientInfoCard');
    const appointment = checkinState.selectedAppointment;
    
    const dataHora = new Date(appointment.dataHora);
    const horario = dataHora.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit'
    });

    patientInfoCard.innerHTML = `
        <div style="background: white; border-radius: 10px; padding: 20px; margin: 20px 0; border: 1px solid #e0e0e0;">
            <h4>📋 Detalhes da Consulta</h4>
            <p><strong>Paciente:</strong> ${appointment.paciente.nome}</p>
            <p><strong>Horário:</strong> ${horario}</p>
            <p><strong>Médico:</strong> Dr. ${appointment.psicologo?.nome || 'Clayton'}</p>
            <p><strong>Check-in:</strong> ${new Date().toLocaleTimeString('pt-BR')}</p>
            <span class="status-badge status-chegou">Paciente Chegou</span>
        </div>
    `;
}

// Buscar posição na fila
async function buscarPosicaoFila() {
    try {
        const response = await fetch(`/api/agendamento/fila/posicao/${checkinState.selectedAppointment.id}`);
        const data = await response.json();

        if (response.ok) {
            checkinState.queueInfo = data;
            document.getElementById('queuePosition').textContent = `${data.posicao}º`;
        }
    } catch (error) {
        console.error('Erro ao buscar posição na fila:', error);
        document.getElementById('queuePosition').textContent = '-';
    }
}

// Voltar ao início
function voltarInicio() {
    checkinState = {
        currentSection: 'search',
        selectedAppointment: null,
        appointments: [],
        queueInfo: null
    };

    // Limpar campos
    document.getElementById('searchCpf').value = '';
    document.getElementById('searchPhone').value = '';
    document.getElementById('appointmentsList').style.display = 'none';
    document.getElementById('alerts').innerHTML = '';

    showSection('search');
}

// Funções auxiliares
function getStatusClass(status) {
    switch (status) {
        case 'Agendado': return 'agendado';
        case 'Confirmado': return 'agendado';
        case 'Realizado': return 'finalizado';
        case 'Cancelado': return 'cancelado';
        case 'Faltou': return 'cancelado';
        case 'Remarcado': return 'agendado';
        default: return 'agendado';
    }
}

function getStatusText(status) {
    switch (status) {
        case 'Agendado': return 'Agendado';
        case 'Confirmado': return 'Confirmado';
        case 'Realizado': return 'Finalizado';
        case 'Cancelado': return 'Cancelado';
        case 'Faltou': return 'Faltou';
        case 'Remarcado': return 'Remarcado';
        default: return status;
    }
}

function showAlert(message, type) {
    const alerts = document.getElementById('alerts');
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.innerHTML = message;
    
    alerts.innerHTML = '';
    alerts.appendChild(alertDiv);
    
    // Auto-remover após 5 segundos
    setTimeout(() => {
        alertDiv.remove();
    }, 5000);
    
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

// Configurar formatação automática
function setupInputFormatting() {
    // CPF
    document.getElementById('searchCpf').addEventListener('input', function(e) {
        let value = e.target.value.replace(/\D/g, '');
        e.target.value = value;
    });

    // Telefone
    document.getElementById('searchPhone').addEventListener('input', function(e) {
        let value = e.target.value.replace(/\D/g, '');
        if (value.length <= 11) {
            if (value.length <= 10) {
                value = value.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
            } else {
                value = value.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
            }
        }
        e.target.value = value;
    });

    // Enter para buscar
    document.addEventListener('keypress', function(e) {
        if (e.key === 'Enter' && checkinState.currentSection === 'search') {
            buscarAgendamentos();
        }
    });
}

// Atualização automática da fila (a cada 30 segundos)
setInterval(async function() {
    if (checkinState.currentSection === 'confirmation' && checkinState.selectedAppointment) {
        await buscarPosicaoFila();
    }
}, 30000);