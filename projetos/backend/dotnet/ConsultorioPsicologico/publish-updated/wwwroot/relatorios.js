// Estado global dos relatórios
let relatoriosState = {
    dadosCarregados: false,
    filtrosAtuais: {
        periodo: 'mes',
        dataInicio: null,
        dataFim: null,
        medico: ''
    },
    graficos: {},
    dadosOriginais: {}
};

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    // Inicializar sistema de notificações
    if (typeof SistemaNotificacoes !== 'undefined') {
        window.sistemaNotificacoes = new SistemaNotificacoes();
        inicializarNotificacoes();
    }

    configurarEventListeners();
    configurarDatasPadrao();
    carregarDadosIniciais();
});

function inicializarNotificacoes() {
    window.sistemaNotificacoes.info(
        'Sistema de relatórios carregado com sucesso!',
        '📊 Relatórios'
    );
}

function configurarEventListeners() {
    // Listener para mudança de período
    document.getElementById('periodoSelect').addEventListener('change', function() {
        const valor = this.value;
        const dataInicioContainer = document.getElementById('dataInicioContainer');
        const dataFimContainer = document.getElementById('dataFimContainer');
        
        if (valor === 'customizado') {
            dataInicioContainer.style.display = 'block';
            dataFimContainer.style.display = 'block';
        } else {
            dataInicioContainer.style.display = 'none';
            dataFimContainer.style.display = 'none';
            configurarDatasPadrao();
        }
    });

    // Listeners para tipos de relatório customizado
    document.querySelectorAll('.relatorio-tipo').forEach(el => {
        el.addEventListener('click', function() {
            document.querySelectorAll('.relatorio-tipo').forEach(r => r.classList.remove('active'));
            this.classList.add('active');
        });
    });
}

function configurarDatasPadrao() {
    const hoje = new Date();
    const periodo = document.getElementById('periodoSelect').value;
    
    let dataInicio, dataFim;
    
    switch(periodo) {
        case 'hoje':
            dataInicio = dataFim = hoje;
            break;
        case 'semana':
            dataInicio = new Date(hoje);
            dataInicio.setDate(hoje.getDate() - hoje.getDay());
            dataFim = hoje;
            break;
        case 'mes':
            dataInicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
            dataFim = hoje;
            break;
        case 'trimestre':
            const trimestre = Math.floor(hoje.getMonth() / 3);
            dataInicio = new Date(hoje.getFullYear(), trimestre * 3, 1);
            dataFim = hoje;
            break;
        case 'ano':
            dataInicio = new Date(hoje.getFullYear(), 0, 1);
            dataFim = hoje;
            break;
        default:
            dataInicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
            dataFim = hoje;
    }
    
    relatoriosState.filtrosAtuais.dataInicio = dataInicio;
    relatoriosState.filtrosAtuais.dataFim = dataFim;
    relatoriosState.filtrosAtuais.periodo = periodo;
}

// Carregamento de dados
async function carregarDadosIniciais() {
    try {
        showLoading(true);
        
        const dados = await mockApiCarregarDados();
        relatoriosState.dadosOriginais = dados;
        
        processarDados();
        renderizarMetricas();
        renderizarGraficos();
        renderizarTabela();
        
        relatoriosState.dadosCarregados = true;
        showLoading(false);
        
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.sucesso(
                'Dados dos relatórios carregados com sucesso',
                '✅ Dados Carregados'
            );
        }
    } catch (error) {
        console.error('Erro ao carregar dados:', error);
        showLoading(false);
        
        if (window.sistemaNotificacoes) {
            window.sistemaNotificacoes.erro(
                'Erro ao carregar dados dos relatórios',
                '❌ Erro de Carregamento'
            );
        }
    }
}

// Mock API - substituir por dados reais
async function mockApiCarregarDados() {
    return new Promise(resolve => {
        setTimeout(() => {
            resolve({
                metricas: {
                    totalConsultas: 156,
                    changeConsultas: 12.5,
                    faturamento: 23450.00,
                    changeFaturamento: 8.3,
                    novosUnicospacientes: 23,
                    changeNovos: 15.2,
                    tempoMedio: 45,
                    changeTempo: -3.1
                },
                consultasPorDia: [
                    { data: '2024-01-01', total: 12, valor: 1800 },
                    { data: '2024-01-02', total: 15, valor: 2250 },
                    { data: '2024-01-03', total: 10, valor: 1500 },
                    { data: '2024-01-04', total: 18, valor: 2700 },
                    { data: '2024-01-05', total: 14, valor: 2100 },
                    { data: '2024-01-06', total: 8, valor: 1200 },
                    { data: '2024-01-07', total: 6, valor: 900 }
                ],
                porEspecialidade: [
                    { nome: 'Clínica Geral', total: 45, cor: '#007bff' },
                    { nome: 'Cardiologia', total: 32, cor: '#28a745' },
                    { nome: 'Dermatologia', total: 28, cor: '#ffc107' },
                    { nome: 'Neurologia', total: 25, cor: '#dc3545' },
                    { nome: 'Pediatria', total: 26, cor: '#6f42c1' }
                ],
                faturamentoPorMes: [
                    { mes: 'Jan', valor: 18500 },
                    { mes: 'Fev', valor: 21200 },
                    { mes: 'Mar', valor: 23450 },
                    { mes: 'Abr', valor: 19800 },
                    { mes: 'Mai', valor: 25600 },
                    { mes: 'Jun', valor: 27300 }
                ],
                horariosPico: [
                    { hora: '08:00', consultas: 8 },
                    { hora: '09:00', consultas: 15 },
                    { hora: '10:00', consultas: 22 },
                    { hora: '11:00', consultas: 18 },
                    { hora: '14:00', consultas: 25 },
                    { hora: '15:00', consultas: 20 },
                    { hora: '16:00', consultas: 16 },
                    { hora: '17:00', consultas: 12 }
                ],
                consultasDetalhadas: [
                    {
                        data: '2024-01-15 09:30',
                        paciente: 'Maria Silva Santos',
                        medico: 'Dr. Silva',
                        tipo: 'Consulta Geral',
                        status: 'Concluída',
                        duracao: '45 min',
                        valor: 'R$ 150,00'
                    },
                    {
                        data: '2024-01-15 10:15',
                        paciente: 'João Carlos Oliveira',
                        medico: 'Dra. Santos',
                        tipo: 'Cardiologia',
                        status: 'Concluída',
                        duracao: '60 min',
                        valor: 'R$ 200,00'
                    },
                    {
                        data: '2024-01-15 14:00',
                        paciente: 'Ana Paula Costa',
                        medico: 'Dr. Oliveira',
                        tipo: 'Dermatologia',
                        status: 'Em andamento',
                        duracao: '30 min',
                        valor: 'R$ 120,00'
                    },
                    {
                        data: '2024-01-15 15:30',
                        paciente: 'Pedro Henrique Lima',
                        medico: 'Dr. Silva',
                        tipo: 'Retorno',
                        status: 'Agendada',
                        duracao: '30 min',
                        valor: 'R$ 100,00'
                    }
                ]
            });
        }, 1000);
    });
}

function processarDados() {
    // Processar dados baseado nos filtros atuais
    // Por enquanto usar dados mock
}

// Renderização das métricas
function renderizarMetricas() {
    const metricas = relatoriosState.dadosOriginais.metricas;
    
    document.getElementById('totalConsultas').textContent = metricas.totalConsultas;
    document.getElementById('changeConsultas').textContent = `+${metricas.changeConsultas}%`;
    
    document.getElementById('faturamento').textContent = 
        `R$ ${metricas.faturamento.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
    document.getElementById('changeFaturamento').textContent = `+${metricas.changeFaturamento}%`;
    
    document.getElementById('novosUnicospacientes').textContent = metricas.novosUnicospacientes;
    document.getElementById('changeNovos').textContent = `+${metricas.changeNovos}%`;
    
    document.getElementById('tempoMedio').textContent = `${metricas.tempoMedio}min`;
    document.getElementById('changeTempo').textContent = `${metricas.changeTempo}%`;
    document.getElementById('changeTempo').className = `metric-change ${metricas.changeTempo >= 0 ? 'metric-positive' : 'metric-negative'}`;
}

// Renderização dos gráficos
function renderizarGraficos() {
    renderizarGraficoConsultas();
    renderizarGraficoEspecialidades();
    renderizarGraficoFaturamento();
    renderizarGraficoHorarios();
}

function renderizarGraficoConsultas() {
    const ctx = document.getElementById('graficoConsultas').getContext('2d');
    const dados = relatoriosState.dadosOriginais.consultasPorDia;
    
    if (relatoriosState.graficos.consultas) {
        relatoriosState.graficos.consultas.destroy();
    }
    
    relatoriosState.graficos.consultas = new Chart(ctx, {
        type: 'line',
        data: {
            labels: dados.map(d => new Date(d.data).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })),
            datasets: [{
                label: 'Consultas',
                data: dados.map(d => d.total),
                borderColor: '#007bff',
                backgroundColor: 'rgba(0, 123, 255, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

function renderizarGraficoEspecialidades() {
    const ctx = document.getElementById('graficoEspecialidades').getContext('2d');
    const dados = relatoriosState.dadosOriginais.porEspecialidade;
    
    if (relatoriosState.graficos.especialidades) {
        relatoriosState.graficos.especialidades.destroy();
    }
    
    relatoriosState.graficos.especialidades = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: dados.map(d => d.nome),
            datasets: [{
                data: dados.map(d => d.total),
                backgroundColor: dados.map(d => d.cor)
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

function renderizarGraficoFaturamento() {
    const ctx = document.getElementById('graficoFaturamento').getContext('2d');
    const dados = relatoriosState.dadosOriginais.faturamentoPorMes;
    
    if (relatoriosState.graficos.faturamento) {
        relatoriosState.graficos.faturamento.destroy();
    }
    
    relatoriosState.graficos.faturamento = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: dados.map(d => d.mes),
            datasets: [{
                label: 'Faturamento (R$)',
                data: dados.map(d => d.valor),
                backgroundColor: 'rgba(40, 167, 69, 0.8)',
                borderColor: '#28a745',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return 'R$ ' + value.toLocaleString('pt-BR');
                        }
                    }
                }
            }
        }
    });
}

function renderizarGraficoHorarios() {
    const ctx = document.getElementById('graficoHorarios').getContext('2d');
    const dados = relatoriosState.dadosOriginais.horariosPico;
    
    if (relatoriosState.graficos.horarios) {
        relatoriosState.graficos.horarios.destroy();
    }
    
    relatoriosState.graficos.horarios = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: dados.map(d => d.hora),
            datasets: [{
                label: 'Consultas',
                data: dados.map(d => d.consultas),
                backgroundColor: 'rgba(255, 193, 7, 0.8)',
                borderColor: '#ffc107',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

// Renderização da tabela
function renderizarTabela() {
    const tbody = document.getElementById('tabelaConsultas');
    const consultas = relatoriosState.dadosOriginais.consultasDetalhadas;
    
    let html = '';
    consultas.forEach(consulta => {
        const statusClass = {
            'Concluída': 'success',
            'Em andamento': 'warning',
            'Agendada': 'info',
            'Cancelada': 'danger'
        }[consulta.status] || 'secondary';
        
        html += `
            <tr>
                <td>${new Date(consulta.data).toLocaleString('pt-BR')}</td>
                <td>${consulta.paciente}</td>
                <td>${consulta.medico}</td>
                <td>${consulta.tipo}</td>
                <td><span class="badge bg-${statusClass}">${consulta.status}</span></td>
                <td>${consulta.duracao}</td>
                <td>${consulta.valor}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="verDetalhes('${consulta.paciente}')">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    
    tbody.innerHTML = html;
}

// Filtros e controles
function aplicarFiltros() {
    configurarDatasPadrao();
    relatoriosState.filtrosAtuais.medico = document.getElementById('medicoSelect').value;
    
    // Recarregar dados com filtros
    carregarDadosIniciais();
}

function limparFiltros() {
    document.getElementById('periodoSelect').value = 'mes';
    document.getElementById('medicoSelect').value = '';
    
    document.getElementById('dataInicioContainer').style.display = 'none';
    document.getElementById('dataFimContainer').style.display = 'none';
    
    aplicarFiltros();
    
    if (window.sistemaNotificacoes) {
        window.sistemaNotificacoes.info('Filtros limpos', '🔄 Filtros');
    }
}

function gerarRelatorio() {
    aplicarFiltros();
    
    if (window.sistemaNotificacoes) {
        window.sistemaNotificacoes.info('Relatório atualizado', '📊 Relatório');
    }
}

// Exportação
function exportarGrafico(tipo) {
    const canvas = document.getElementById(`grafico${tipo.charAt(0).toUpperCase() + tipo.slice(1)}`);
    
    // Criar link de download
    const link = document.createElement('a');
    link.download = `grafico_${tipo}_${new Date().toISOString().split('T')[0]}.png`;
    link.href = canvas.toDataURL();
    link.click();
    
    if (window.sistemaNotificacoes) {
        window.sistemaNotificacoes.sucesso(
            `Gráfico de ${tipo} exportado com sucesso`,
            '💾 Export'
        );
    }
}

function exportarTabela(formato) {
    const consultas = relatoriosState.dadosOriginais.consultasDetalhadas;
    
    switch(formato) {
        case 'csv':
            exportarCSV(consultas);
            break;
        case 'excel':
            exportarExcel(consultas);
            break;
        case 'pdf':
            exportarPDF(consultas);
            break;
    }
    
    if (window.sistemaNotificacoes) {
        window.sistemaNotificacoes.sucesso(
            `Relatório exportado em formato ${formato.toUpperCase()}`,
            '💾 Export'
        );
    }
}

function exportarCSV(dados) {
    const headers = ['Data', 'Paciente', 'Médico', 'Tipo', 'Status', 'Duração', 'Valor'];
    const csvContent = [
        headers.join(','),
        ...dados.map(row => [
            row.data,
            row.paciente,
            row.medico,
            row.tipo,
            row.status,
            row.duracao,
            row.valor
        ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const link = document.createElement('a');
    link.download = `relatorio_consultas_${new Date().toISOString().split('T')[0]}.csv`;
    link.href = URL.createObjectURL(blob);
    link.click();
}

function exportarExcel(dados) {
    // Implementar exportação Excel (requer biblioteca como SheetJS)
    console.log('Exportar Excel:', dados);
}

function exportarPDF(dados) {
    // Implementar exportação PDF (requer biblioteca como jsPDF)
    console.log('Exportar PDF:', dados);
}

// Relatório customizado
function gerarRelatorioCustomizado() {
    const tipoSelecionado = document.querySelector('.relatorio-tipo.active').dataset.tipo;
    const formato = document.getElementById('formatoSaida').value;
    const dataInicio = document.getElementById('customDataInicio').value;
    const dataFim = document.getElementById('customDataFim').value;
    const incluirGraficos = document.getElementById('incluirGraficos').checked;
    const incluirDetalhes = document.getElementById('incluirDetalhes').checked;
    const enviarEmail = document.getElementById('enviarEmail').checked;
    
    showLoading(true);
    
    // Simular geração do relatório
    setTimeout(() => {
        showLoading(false);
        
        // Fechar modal
        bootstrap.Modal.getInstance(document.getElementById('modalRelatorioCustom')).hide();
        
        if (window.sistemaNotificacoes) {
            let mensagem = `Relatório de ${tipoSelecionado} gerado em formato ${formato.toUpperCase()}`;
            if (enviarEmail) mensagem += ' e enviado por email';
            
            window.sistemaNotificacoes.sucesso(mensagem, '📋 Relatório Customizado');
        }
    }, 2000);
}

// Utilitários
function verDetalhes(paciente) {
    if (window.sistemaNotificacoes) {
        window.sistemaNotificacoes.info(
            `Abrindo detalhes da consulta de ${paciente}`,
            '👁️ Detalhes'
        );
    }
}

function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    overlay.style.display = show ? 'flex' : 'none';
}

// Cleanup
window.addEventListener('beforeunload', function() {
    Object.values(relatoriosState.graficos).forEach(grafico => {
        if (grafico) grafico.destroy();
    });
});