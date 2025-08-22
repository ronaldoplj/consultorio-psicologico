// Mock API para demonstração quando servidor .NET não estiver disponível
(function() {
    // Dados mockados
    const mockData = {
        pacientes: [
            {
                id: 1,
                nome: "Maria Silva", 
                email: "maria.silva@email.com",
                telefone: "(11) 98888-8888",
                dataNascimento: "1985-05-15T00:00:00",
                cpf: "12345678901",
                endereco: "Rua das Flores, 123 - São Paulo/SP",
                profissao: "Professora"
            },
            {
                id: 2,
                nome: "João Santos",
                email: "joao.santos@email.com", 
                telefone: "(11) 97777-7777",
                dataNascimento: "1990-08-22T00:00:00",
                cpf: "98765432109",
                endereco: "Av. Paulista, 456 - São Paulo/SP",
                profissao: "Engenheiro"
            }
        ],
        agendamentos: [
            {
                id: 1,
                pacienteId: 1,
                dataHora: new Date(Date.now() + 24*60*60*1000).toISOString(), // Amanhã
                duracaoMinutos: 50,
                status: 0,
                observacoes: "Sessão de acompanhamento",
                paciente: { nome: "Maria Silva" }
            },
            {
                id: 2,
                pacienteId: 2,
                dataHora: new Date(Date.now() + 2*24*60*60*1000).toISOString(), // Depois de amanhã  
                duracaoMinutos: 50,
                status: 0,
                observacoes: "Primeira consulta",
                paciente: { nome: "João Santos" }
            }
        ],
        dashboard: {
            totalPacientesAtivos: 3,
            totalConsultasHoje: 2,
            totalConsultasSemana: 5,
            totalConsultasMes: 18,
            proximasConsultas: [
                {
                    pacienteNome: "Maria Silva",
                    dataHora: new Date(Date.now() + 24*60*60*1000).toISOString(),
                    status: "Agendado"
                }
            ]
        },
        prontuarios: [
            {
                id: 1,
                pacienteId: 1,
                dataCriacao: "2024-01-15T00:00:00",
                sessoes: [{id: 1}, {id: 2}],
                anexos: []
            }
        ]
    };

    // Interceptar fetch para APIs mockadas
    const originalFetch = window.fetch;
    window.fetch = function(url, options) {
        // Se URL contém /api/, interceptar
        if (url.includes('/api/')) {
            return new Promise((resolve) => {
                setTimeout(() => { // Simular delay de rede
                    let response;
                    
                    if (url.includes('/api/dashboard')) {
                        response = mockData.dashboard;
                    } else if (url.includes('/api/paciente')) {
                        response = mockData.pacientes;
                    } else if (url.includes('/api/agendamento')) {
                        if (options && options.method === 'POST') {
                            const newAgendamento = {
                                id: mockData.agendamentos.length + 1,
                                ...JSON.parse(options.body),
                                paciente: { nome: "Paciente Teste" }
                            };
                            mockData.agendamentos.push(newAgendamento);
                            response = newAgendamento;
                        } else {
                            response = mockData.agendamentos;
                        }
                    } else if (url.includes('/api/prontuario/paciente/')) {
                        response = mockData.prontuarios[0];
                    } else {
                        response = { error: "API não implementada no mock" };
                    }
                    
                    resolve({
                        ok: true,
                        json: () => Promise.resolve(response),
                        text: () => Promise.resolve(JSON.stringify(response))
                    });
                }, 200);
            });
        }
        
        // Para URLs que não são API, usar fetch normal
        return originalFetch.apply(this, arguments);
    };
})();