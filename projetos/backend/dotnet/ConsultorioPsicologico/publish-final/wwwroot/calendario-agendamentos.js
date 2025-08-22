// Estado global do calendário
let calendarState = {
    currentView: 'month',
    currentDate: new Date(),
    appointments: [],
    doctors: [],
    patients: [],
    selectedDoctor: 'all',
    draggedAppointment: null
};

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    initializeCalendar();
});

// Inicializar calendário
async function initializeCalendar() {
    try {
        showLoading(true);
        
        // Carregar dados iniciais
        await Promise.all([
            loadDoctors(),
            loadPatients(),
            loadAppointments()
        ]);
        
        // Renderizar calendário
        renderCalendar();
        updatePeriodDisplay();
        
        // Inicializar notificações
        window.sistemaNotificacoes.info(
            'Calendário carregado! Use drag & drop para reagendar consultas.',
            '📅 Calendário Ativo'
        );
        
    } catch (error) {
        console.error('Erro ao inicializar calendário:', error);
        showAlert('Erro ao carregar calendário', 'danger');
    } finally {
        showLoading(false);
    }
}

// Carregar médicos
async function loadDoctors() {
    try {
        // Mock data - em produção, buscar da API
        calendarState.doctors = [
            { id: 1, nome: 'Dr. João Silva' },
            { id: 2, nome: 'Dra. Maria Santos' },
            { id: 3, nome: 'Dr. Pedro Costa' }
        ];
        
        renderDoctorFilters();
        populateDoctorSelect();
    } catch (error) {
        console.error('Erro ao carregar médicos:', error);
    }
}

// Carregar pacientes
async function loadPatients() {
    try {
        // Mock data - em produção, buscar da API
        calendarState.patients = [
            { id: 1, nome: 'Maria Silva' },
            { id: 2, nome: 'João Santos' },
            { id: 3, nome: 'Ana Costa' },
            { id: 4, nome: 'Carlos Oliveira' },
            { id: 5, nome: 'Fernanda Lima' }
        ];
        
        populatePatientSelect();
    } catch (error) {
        console.error('Erro ao carregar pacientes:', error);
    }
}

// Carregar agendamentos
async function loadAppointments() {
    try {
        // Mock data - em produção, buscar da API baseado na data atual
        const hoje = new Date();
        calendarState.appointments = [
            {
                id: 1,
                pacienteId: 1,
                pacienteNome: 'Maria Silva',
                medicoId: 1,
                medicoNome: 'Dr. João Silva',
                dataHora: new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 1, 9, 0),
                duracao: 60,
                status: 2,
                statusNome: 'Confirmado',
                observacoes: 'Consulta de acompanhamento'
            },
            {
                id: 2,
                pacienteId: 2,
                pacienteNome: 'João Santos',
                medicoId: 2,
                medicoNome: 'Dra. Maria Santos',
                dataHora: new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 2, 14, 0),
                duracao: 45,
                status: 1,
                statusNome: 'Agendado',
                observacoes: 'Primeira consulta'
            },
            {
                id: 3,
                pacienteId: 3,
                pacienteNome: 'Ana Costa',
                medicoId: 1,
                medicoNome: 'Dr. João Silva',
                dataHora: new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 3, 10, 0),
                duracao: 60,
                status: 5,
                statusNome: 'Cancelado',
                observacoes: 'Cancelado pelo paciente'
            }
        ];
    } catch (error) {
        console.error('Erro ao carregar agendamentos:', error);
    }
}

// Renderizar filtros de médicos
function renderDoctorFilters() {
    const container = document.getElementById('doctorFilters');
    
    // Manter o botão "Todos"
    const allFilter = container.querySelector('[data-doctor="all"]');
    container.innerHTML = '';
    container.appendChild(allFilter);
    
    // Adicionar filtros dos médicos
    calendarState.doctors.forEach(doctor => {
        const filter = document.createElement('div');
        filter.className = 'doctor-filter';
        filter.dataset.doctor = doctor.id;
        filter.innerHTML = `<i class="fas fa-user-md me-2"></i>${doctor.nome}`;
        filter.onclick = () => filterByDoctor(doctor.id);
        container.appendChild(filter);
    });
}

// Filtrar por médico
function filterByDoctor(doctorId) {
    calendarState.selectedDoctor = doctorId;
    
    // Atualizar UI dos filtros
    document.querySelectorAll('.doctor-filter').forEach(filter => {
        filter.classList.remove('active');
    });
    document.querySelector(`[data-doctor="${doctorId}"]`).classList.add('active');
    
    // Rerender calendário
    renderCalendar();
}

// Popular select de médicos
function populateDoctorSelect() {
    const select = document.getElementById('medicoId');
    select.innerHTML = '<option value="">Selecione o médico</option>';
    
    calendarState.doctors.forEach(doctor => {
        const option = document.createElement('option');
        option.value = doctor.id;
        option.textContent = doctor.nome;
        select.appendChild(option);
    });
}

// Popular select de pacientes
function populatePatientSelect() {
    const select = document.getElementById('pacienteId');
    select.innerHTML = '<option value="">Selecione o paciente</option>';
    
    calendarState.patients.forEach(patient => {
        const option = document.createElement('option');
        option.value = patient.id;
        option.textContent = patient.nome;
        select.appendChild(option);
    });
}

// Mudar visualização
function changeView(view) {
    calendarState.currentView = view;
    
    // Atualizar botões
    document.querySelectorAll('.btn-view').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-view="${view}"]`).classList.add('active');
    
    // Renderizar calendário
    renderCalendar();
    updatePeriodDisplay();
}

// Renderizar calendário
function renderCalendar() {
    const grid = document.getElementById('calendarGrid');
    
    switch (calendarState.currentView) {
        case 'month':
            renderMonthView(grid);
            break;
        case 'week':
            renderWeekView(grid);
            break;
        case 'day':
            renderDayView(grid);
            break;
    }
}

// Renderizar visualização mensal
function renderMonthView(container) {
    const year = calendarState.currentDate.getFullYear();
    const month = calendarState.currentDate.getMonth();
    
    // Limpar container
    container.innerHTML = '';
    container.className = 'calendar-grid';
    
    // Headers dos dias da semana
    const dayHeaders = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    dayHeaders.forEach(day => {
        const header = document.createElement('div');
        header.className = 'calendar-day-header';
        header.textContent = day;
        container.appendChild(header);
    });
    
    // Primeiro dia do mês e último dia do mês anterior
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    // Renderizar 42 dias (6 semanas)
    for (let i = 0; i < 42; i++) {
        const currentDate = new Date(startDate);
        currentDate.setDate(startDate.getDate() + i);
        
        const dayElement = createDayElement(currentDate, month);
        container.appendChild(dayElement);
    }
}

// Renderizar visualização semanal
function renderWeekView(container) {
    container.innerHTML = '';
    container.className = 'time-slots';
    
    // Obter início da semana
    const startOfWeek = new Date(calendarState.currentDate);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    
    // Headers dos dias
    const weekHeader = document.createElement('div');
    weekHeader.className = 'time-label';
    weekHeader.textContent = 'Hora';
    container.appendChild(weekHeader);
    
    for (let i = 0; i < 7; i++) {
        const day = new Date(startOfWeek);
        day.setDate(startOfWeek.getDate() + i);
        
        const header = document.createElement('div');
        header.className = 'calendar-day-header';
        header.textContent = formatDate(day, 'short');
        container.appendChild(header);
    }
    
    // Slots de horários
    for (let hour = 8; hour <= 18; hour++) {
        // Label do horário
        const timeLabel = document.createElement('div');
        timeLabel.className = 'time-label';
        timeLabel.textContent = `${hour.toString().padStart(2, '0')}:00`;
        container.appendChild(timeLabel);
        
        // Slots para cada dia da semana
        for (let i = 0; i < 7; i++) {
            const day = new Date(startOfWeek);
            day.setDate(startOfWeek.getDate() + i);
            day.setHours(hour, 0, 0, 0);
            
            const slot = createTimeSlot(day);
            container.appendChild(slot);
        }
    }
}

// Renderizar visualização diária
function renderDayView(container) {
    container.innerHTML = '';
    container.className = 'time-slots';
    
    const currentDay = new Date(calendarState.currentDate);
    
    // Header
    const dayHeader = document.createElement('div');
    dayHeader.className = 'calendar-day-header';
    dayHeader.style.gridColumn = '1 / -1';
    dayHeader.textContent = formatDate(currentDay, 'full');
    container.appendChild(dayHeader);
    
    // Slots de horários
    for (let hour = 8; hour <= 18; hour++) {
        const timeLabel = document.createElement('div');
        timeLabel.className = 'time-label';
        timeLabel.textContent = `${hour.toString().padStart(2, '0')}:00`;
        container.appendChild(timeLabel);
        
        const day = new Date(currentDay);
        day.setHours(hour, 0, 0, 0);
        
        const slot = createTimeSlot(day);
        slot.style.gridColumn = '2';
        container.appendChild(slot);
    }
}

// Criar elemento de dia
function createDayElement(date, currentMonth) {
    const dayElement = document.createElement('div');
    dayElement.className = 'calendar-day';
    
    // Classes condicionais
    if (date.getMonth() !== currentMonth) {
        dayElement.classList.add('other-month');
    }
    
    if (isToday(date)) {
        dayElement.classList.add('today');
    }
    
    // Número do dia
    const dayNumber = document.createElement('div');
    dayNumber.className = 'day-number';
    dayNumber.textContent = date.getDate();
    dayElement.appendChild(dayNumber);
    
    // Agendamentos do dia
    const dayAppointments = getAppointmentsForDay(date);
    dayAppointments.forEach(appointment => {
        const appointmentElement = createAppointmentElement(appointment);
        dayElement.appendChild(appointmentElement);
    });
    
    // Event listeners
    dayElement.addEventListener('click', () => {
        const dateStr = date.toISOString().split('T')[0];
        document.getElementById('dataConsulta').value = dateStr;
        novoAgendamento();
    });
    
    // Drag & Drop
    dayElement.addEventListener('dragover', handleDragOver);
    dayElement.addEventListener('drop', (e) => handleDrop(e, date));
    
    return dayElement;
}

// Criar slot de tempo
function createTimeSlot(date) {
    const slot = document.createElement('div');
    slot.className = 'time-slot';
    
    // Agendamentos do horário
    const slotAppointments = getAppointmentsForTimeSlot(date);
    slotAppointments.forEach(appointment => {
        const appointmentElement = createAppointmentElement(appointment);
        slot.appendChild(appointmentElement);
    });
    
    // Event listeners
    slot.addEventListener('click', () => {
        const dateStr = date.toISOString().split('T')[0];
        const timeStr = date.toTimeString().substring(0, 5);
        document.getElementById('dataConsulta').value = dateStr;
        document.getElementById('horarioConsulta').value = timeStr;
        novoAgendamento();
    });
    
    // Drag & Drop
    slot.addEventListener('dragover', handleDragOver);
    slot.addEventListener('drop', (e) => handleDrop(e, date));
    
    return slot;
}

// Criar elemento de agendamento
function createAppointmentElement(appointment) {
    const element = document.createElement('div');
    element.className = 'appointment';
    element.dataset.appointmentId = appointment.id;
    element.draggable = true;
    
    // Classe de status
    const statusClass = getStatusClass(appointment.status);
    element.classList.add(`status-${statusClass}`);
    
    // Conteúdo
    const time = formatTime(appointment.dataHora);
    element.innerHTML = `
        <div class="fw-bold">${time} - ${appointment.pacienteNome}</div>
        <div class="small">${appointment.medicoNome}</div>
    `;
    
    // Event listeners
    element.addEventListener('click', (e) => {
        e.stopPropagation();
        editAppointment(appointment.id);
    });
    
    element.addEventListener('dragstart', (e) => {
        handleDragStart(e, appointment);
    });
    
    element.addEventListener('dragend', handleDragEnd);
    
    return element;
}

// Obter agendamentos para um dia
function getAppointmentsForDay(date) {
    return calendarState.appointments.filter(appointment => {
        const appointmentDate = new Date(appointment.dataHora);
        return appointmentDate.toDateString() === date.toDateString() &&
               (calendarState.selectedDoctor === 'all' || appointment.medicoId == calendarState.selectedDoctor);
    });
}

// Obter agendamentos para um slot de tempo
function getAppointmentsForTimeSlot(date) {
    return calendarState.appointments.filter(appointment => {
        const appointmentDate = new Date(appointment.dataHora);
        return appointmentDate.toDateString() === date.toDateString() &&
               appointmentDate.getHours() === date.getHours() &&
               (calendarState.selectedDoctor === 'all' || appointment.medicoId == calendarState.selectedDoctor);
    });
}

// Drag & Drop handlers
function handleDragStart(e, appointment) {
    calendarState.draggedAppointment = appointment;
    e.target.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', e.target.outerHTML);
}

function handleDragEnd(e) {
    e.target.classList.remove('dragging');
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    e.currentTarget.classList.add('drag-over');
}

function handleDrop(e, targetDate) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    
    if (!calendarState.draggedAppointment) return;
    
    // Calcular nova data/hora
    const appointment = calendarState.draggedAppointment;
    const newDateTime = new Date(targetDate);
    
    // Se for slot de tempo, usar horário específico
    if (e.currentTarget.classList.contains('time-slot')) {
        // Horário já está correto no targetDate
    } else {
        // Se for dia, manter horário original
        const originalTime = new Date(appointment.dataHora);
        newDateTime.setHours(originalTime.getHours(), originalTime.getMinutes());
    }
    
    // Confirmar reagendamento
    if (confirm(`Deseja reagendar ${appointment.pacienteNome} para ${formatDateTime(newDateTime)}?`)) {
        reagendarAppointment(appointment.id, newDateTime);
    }
    
    calendarState.draggedAppointment = null;
}

// Reagendar agendamento
async function reagendarAppointment(appointmentId, newDateTime) {
    try {
        showLoading(true);
        
        // Encontrar agendamento
        const appointment = calendarState.appointments.find(a => a.id === appointmentId);
        if (!appointment) return;
        
        // Atualizar dados locais (em produção, fazer call para API)
        appointment.dataHora = newDateTime;
        
        // Notificação de reagendamento
        window.sistemaNotificacoes.sucesso(
            `Consulta reagendada para ${formatDateTime(newDateTime)}`,
            `📅 ${appointment.pacienteNome}`
        );
        
        // Rerender calendário
        renderCalendar();
        
    } catch (error) {
        console.error('Erro ao reagendar:', error);
        showAlert('Erro ao reagendar consulta', 'danger');
    } finally {
        showLoading(false);
    }
}

// Navegação do calendário
function previousPeriod() {
    switch (calendarState.currentView) {
        case 'month':
            calendarState.currentDate.setMonth(calendarState.currentDate.getMonth() - 1);
            break;
        case 'week':
            calendarState.currentDate.setDate(calendarState.currentDate.getDate() - 7);
            break;
        case 'day':
            calendarState.currentDate.setDate(calendarState.currentDate.getDate() - 1);
            break;
    }
    renderCalendar();
    updatePeriodDisplay();
}

function nextPeriod() {
    switch (calendarState.currentView) {
        case 'month':
            calendarState.currentDate.setMonth(calendarState.currentDate.getMonth() + 1);
            break;
        case 'week':
            calendarState.currentDate.setDate(calendarState.currentDate.getDate() + 7);
            break;
        case 'day':
            calendarState.currentDate.setDate(calendarState.currentDate.getDate() + 1);
            break;
    }
    renderCalendar();
    updatePeriodDisplay();
}

function today() {
    calendarState.currentDate = new Date();
    renderCalendar();
    updatePeriodDisplay();
}

function refreshCalendar() {
    loadAppointments().then(() => {
        renderCalendar();
        showAlert('Calendário atualizado!', 'success');
    });
}

// Atualizar display do período
function updatePeriodDisplay() {
    const display = document.getElementById('currentPeriod');
    let text = '';
    
    switch (calendarState.currentView) {
        case 'month':
            text = formatDate(calendarState.currentDate, 'monthYear');
            break;
        case 'week':
            const startOfWeek = new Date(calendarState.currentDate);
            startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
            const endOfWeek = new Date(startOfWeek);
            endOfWeek.setDate(endOfWeek.getDate() + 6);
            text = `${formatDate(startOfWeek, 'short')} - ${formatDate(endOfWeek, 'short')}`;
            break;
        case 'day':
            text = formatDate(calendarState.currentDate, 'full');
            break;
    }
    
    display.textContent = text;
}

// Modal de agendamento
function novoAgendamento() {
    document.getElementById('modalTitle').textContent = 'Nova Consulta';
    document.getElementById('appointmentForm').reset();
    document.getElementById('appointmentId').value = '';
    document.getElementById('btnDelete').style.display = 'none';
    
    new bootstrap.Modal(document.getElementById('appointmentModal')).show();
}

function editAppointment(appointmentId) {
    const appointment = calendarState.appointments.find(a => a.id === appointmentId);
    if (!appointment) return;
    
    document.getElementById('modalTitle').textContent = 'Editar Consulta';
    document.getElementById('appointmentId').value = appointment.id;
    document.getElementById('pacienteId').value = appointment.pacienteId;
    document.getElementById('medicoId').value = appointment.medicoId;
    
    const dateStr = appointment.dataHora.toISOString().split('T')[0];
    const timeStr = appointment.dataHora.toTimeString().substring(0, 5);
    document.getElementById('dataConsulta').value = dateStr;
    document.getElementById('horarioConsulta').value = timeStr;
    document.getElementById('statusAgendamento').value = appointment.status;
    document.getElementById('duracao').value = appointment.duracao;
    document.getElementById('observacoes').value = appointment.observacoes;
    
    document.getElementById('btnDelete').style.display = 'block';
    
    new bootstrap.Modal(document.getElementById('appointmentModal')).show();
}

// Salvar agendamento
async function saveAppointment() {
    try {
        const form = document.getElementById('appointmentForm');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }
        
        showLoading(true);
        
        const appointmentId = document.getElementById('appointmentId').value;
        const data = {
            pacienteId: parseInt(document.getElementById('pacienteId').value),
            medicoId: parseInt(document.getElementById('medicoId').value),
            dataConsulta: document.getElementById('dataConsulta').value,
            horario: document.getElementById('horarioConsulta').value,
            status: parseInt(document.getElementById('statusAgendamento').value),
            duracao: parseInt(document.getElementById('duracao').value),
            observacoes: document.getElementById('observacoes').value
        };
        
        // Criar data/hora
        const [year, month, day] = data.dataConsulta.split('-');
        const [hour, minute] = data.horario.split(':');
        const dataHora = new Date(year, month - 1, day, hour, minute);
        
        if (appointmentId) {
            // Editar
            const appointment = calendarState.appointments.find(a => a.id == appointmentId);
            if (appointment) {
                appointment.pacienteId = data.pacienteId;
                appointment.medicoId = data.medicoId;
                appointment.dataHora = dataHora;
                appointment.status = data.status;
                appointment.duracao = data.duracao;
                appointment.observacoes = data.observacoes;
                
                // Atualizar nomes
                const paciente = calendarState.patients.find(p => p.id === data.pacienteId);
                const medico = calendarState.doctors.find(d => d.id === data.medicoId);
                appointment.pacienteNome = paciente ? paciente.nome : '';
                appointment.medicoNome = medico ? medico.nome : '';
            }
            showAlert('Consulta atualizada com sucesso!', 'success');
        } else {
            // Criar novo
            const newAppointment = {
                id: Date.now(), // Em produção, vem da API
                pacienteId: data.pacienteId,
                medicoId: data.medicoId,
                dataHora: dataHora,
                status: data.status,
                duracao: data.duracao,
                observacoes: data.observacoes
            };
            
            // Adicionar nomes
            const paciente = calendarState.patients.find(p => p.id === data.pacienteId);
            const medico = calendarState.doctors.find(d => d.id === data.medicoId);
            newAppointment.pacienteNome = paciente ? paciente.nome : '';
            newAppointment.medicoNome = medico ? medico.nome : '';
            
            calendarState.appointments.push(newAppointment);
            window.sistemaNotificacoes.sucesso(
                `Consulta agendada para ${formatDateTime(dataHora)}`,
                `📅 Nova Consulta`
            );
        }
        
        // Fechar modal e rerender
        bootstrap.Modal.getInstance(document.getElementById('appointmentModal')).hide();
        renderCalendar();
        
    } catch (error) {
        console.error('Erro ao salvar agendamento:', error);
        showAlert('Erro ao salvar consulta', 'danger');
    } finally {
        showLoading(false);
    }
}

// Excluir agendamento
async function deleteAppointment() {
    const appointmentId = document.getElementById('appointmentId').value;
    if (!appointmentId) return;
    
    if (!confirm('Tem certeza que deseja excluir esta consulta?')) return;
    
    try {
        showLoading(true);
        
        // Remover da lista
        const index = calendarState.appointments.findIndex(a => a.id == appointmentId);
        if (index > -1) {
            calendarState.appointments.splice(index, 1);
        }
        
        showAlert('Consulta excluída com sucesso!', 'success');
        
        // Fechar modal e rerender
        bootstrap.Modal.getInstance(document.getElementById('appointmentModal')).hide();
        renderCalendar();
        
    } catch (error) {
        console.error('Erro ao excluir agendamento:', error);
        showAlert('Erro ao excluir consulta', 'danger');
    } finally {
        showLoading(false);
    }
}

// Funções auxiliares
function isToday(date) {
    const today = new Date();
    return date.toDateString() === today.toDateString();
}

function formatDate(date, format) {
    const options = {
        short: { month: 'short', day: 'numeric' },
        full: { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' },
        monthYear: { year: 'numeric', month: 'long' }
    };
    
    return date.toLocaleDateString('pt-BR', options[format]);
}

function formatTime(date) {
    return date.toTimeString().substring(0, 5);
}

function formatDateTime(date) {
    return `${formatDate(date, 'short')} às ${formatTime(date)}`;
}

function getStatusClass(status) {
    const statusMap = {
        1: 'pendente',    // Agendado
        2: 'confirmado',  // Confirmado
        3: 'confirmado',  // Em Andamento
        4: 'confirmado',  // Concluído
        5: 'cancelado',   // Cancelado
        6: 'reagendado'   // Reagendado
    };
    
    return statusMap[status] || 'pendente';
}

function voltarDashboard() {
    const tipoUsuario = localStorage.getItem('tipoUsuario');
    
    if (tipoUsuario === 'Doutor') {
        window.location.href = 'dashboard-medico.html';
    } else if (tipoUsuario === 'Recepcionista') {
        window.location.href = 'dashboard-recepcionista.html';
    } else {
        window.location.href = 'index.html';
    }
}

// Funções de UI
function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (show) {
        overlay.classList.add('show');
    } else {
        overlay.classList.remove('show');
    }
}

function showAlert(message, type) {
    const container = document.getElementById('alertsContainer');
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    container.appendChild(alertDiv);
    
    // Auto-remover após 5 segundos
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.remove();
        }
    }, 5000);
}