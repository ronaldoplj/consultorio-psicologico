/**
 * Sistema de Notificações em Tempo Real
 * Gerencia alerts, toasts, status updates e lembretes
 */

class SistemaNotificacoes {
    constructor() {
        this.notificacoes = [];
        this.configuracoes = {
            posicao: 'top-right',
            duracao: 5000,
            maxNotificacoes: 5,
            habilitarSom: true,
            habilitarDesktop: false
        };
        this.init();
    }

    // Inicializar sistema
    init() {
        this.criarContainer();
        this.solicitarPermissaoDesktop();
        this.configurarEventListeners();
        
        // Verificar notificações periodicamente
        setInterval(() => this.verificarStatusUpdates(), 30000); // A cada 30 segundos
        setInterval(() => this.verificarLembretes(), 60000);     // A cada 1 minuto
    }

    // Criar container de notificações
    criarContainer() {
        if (document.getElementById('sistema-notificacoes')) return;

        const container = document.createElement('div');
        container.id = 'sistema-notificacoes';
        container.className = `notificacoes-container ${this.configuracoes.posicao}`;
        container.innerHTML = `
            <style>
                .notificacoes-container {
                    position: fixed;
                    z-index: 9999;
                    max-width: 400px;
                    pointer-events: none;
                }
                
                .notificacoes-container.top-right {
                    top: 20px;
                    right: 20px;
                }
                
                .notificacoes-container.top-left {
                    top: 20px;
                    left: 20px;
                }
                
                .notificacoes-container.bottom-right {
                    bottom: 20px;
                    right: 20px;
                }
                
                .notificacoes-container.bottom-left {
                    bottom: 20px;
                    left: 20px;
                }

                .notificacao {
                    background: white;
                    border-radius: 12px;
                    box-shadow: 0 8px 32px rgba(0,0,0,0.12);
                    margin-bottom: 12px;
                    padding: 16px 20px;
                    min-width: 320px;
                    border-left: 4px solid #667eea;
                    pointer-events: auto;
                    transform: translateX(400px);
                    opacity: 0;
                    transition: all 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
                    position: relative;
                }

                .notificacao.show {
                    transform: translateX(0);
                    opacity: 1;
                }

                .notificacao.hide {
                    transform: translateX(400px);
                    opacity: 0;
                }

                .notificacao.success { border-left-color: #28a745; }
                .notificacao.warning { border-left-color: #ffc107; }
                .notificacao.error { border-left-color: #dc3545; }
                .notificacao.info { border-left-color: #17a2b8; }

                .notificacao-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 8px;
                }

                .notificacao-icon {
                    font-size: 20px;
                    margin-right: 12px;
                    flex-shrink: 0;
                }

                .notificacao-content {
                    flex: 1;
                }

                .notificacao-titulo {
                    font-weight: 600;
                    font-size: 14px;
                    color: #333;
                    margin-bottom: 4px;
                    line-height: 1.2;
                }

                .notificacao-mensagem {
                    font-size: 13px;
                    color: #666;
                    line-height: 1.4;
                }

                .notificacao-acoes {
                    margin-top: 12px;
                    display: flex;
                    gap: 8px;
                }

                .notificacao-btn {
                    background: #667eea;
                    color: white;
                    border: none;
                    border-radius: 6px;
                    padding: 6px 12px;
                    font-size: 12px;
                    cursor: pointer;
                    transition: background-color 0.2s;
                }

                .notificacao-btn:hover {
                    background: #5a6fd8;
                }

                .notificacao-btn.secundario {
                    background: #6c757d;
                }

                .notificacao-btn.secundario:hover {
                    background: #5a6268;
                }

                .notificacao-close {
                    background: none;
                    border: none;
                    font-size: 18px;
                    color: #999;
                    cursor: pointer;
                    padding: 0;
                    width: 24px;
                    height: 24px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 50%;
                    transition: background-color 0.2s;
                }

                .notificacao-close:hover {
                    background: #f0f0f0;
                    color: #666;
                }

                .notificacao-progress {
                    position: absolute;
                    bottom: 0;
                    left: 0;
                    height: 3px;
                    background: rgba(102, 126, 234, 0.3);
                    border-radius: 0 0 12px 12px;
                    transition: width linear;
                }

                .notificacao-progress-bar {
                    height: 100%;
                    background: #667eea;
                    border-radius: 0 0 12px 12px;
                    transition: width linear;
                }

                @media (max-width: 768px) {
                    .notificacoes-container {
                        left: 10px !important;
                        right: 10px !important;
                        max-width: none;
                    }
                    
                    .notificacao {
                        min-width: auto;
                        margin-left: 0;
                        margin-right: 0;
                    }
                }

                /* Animação de pulsação para notificações importantes */
                @keyframes pulsar {
                    0% { transform: scale(1); }
                    50% { transform: scale(1.02); }
                    100% { transform: scale(1); }
                }

                .notificacao.urgente {
                    animation: pulsar 2s infinite;
                    border-left-color: #ff4757 !important;
                }

                .notificacao.urgente .notificacao-titulo {
                    color: #ff4757;
                }
            </style>
        `;

        document.body.appendChild(container);
    }

    // Solicitar permissão para notificações desktop
    async solicitarPermissaoDesktop() {
        if ('Notification' in window) {
            const permissao = await Notification.requestPermission();
            this.configuracoes.habilitarDesktop = permissao === 'granted';
        }
    }

    // Configurar event listeners
    configurarEventListeners() {
        // Escutar eventos customizados
        document.addEventListener('notificacao:nova', (e) => {
            this.mostrar(e.detail);
        });

        document.addEventListener('notificacao:limpar', () => {
            this.limparTodas();
        });

        // Pausar auto-close quando mouse estiver sobre notificação
        document.addEventListener('mouseover', (e) => {
            if (e.target.closest('.notificacao')) {
                const notificacao = e.target.closest('.notificacao');
                this.pausarAutoClose(notificacao);
            }
        });

        document.addEventListener('mouseout', (e) => {
            if (e.target.closest('.notificacao')) {
                const notificacao = e.target.closest('.notificacao');
                this.retomarAutoClose(notificacao);
            }
        });
    }

    // Mostrar notificação
    mostrar(opcoes) {
        const config = {
            tipo: 'info',
            titulo: '',
            mensagem: '',
            duracao: this.configuracoes.duracao,
            autoClose: true,
            acoes: [],
            urgente: false,
            som: true,
            desktop: false,
            ...opcoes
        };

        const id = this.gerarId();
        const elemento = this.criarElementoNotificacao(id, config);
        
        // Limitar número de notificações
        this.limitarNotificacoes();
        
        // Adicionar ao container
        const container = document.getElementById('sistema-notificacoes');
        container.appendChild(elemento);
        
        // Animar entrada
        setTimeout(() => elemento.classList.add('show'), 10);
        
        // Configurar auto-close
        if (config.autoClose && config.duracao > 0) {
            this.configurarAutoClose(elemento, config.duracao);
        }
        
        // Tocar som
        if (config.som && this.configuracoes.habilitarSom) {
            this.tocarSom(config.tipo);
        }
        
        // Notificação desktop
        if (config.desktop && this.configuracoes.habilitarDesktop) {
            this.mostrarDesktop(config);
        }
        
        // Armazenar na lista
        this.notificacoes.push({
            id,
            elemento,
            config,
            timestamp: new Date()
        });
        
        return id;
    }

    // Criar elemento HTML da notificação
    criarElementoNotificacao(id, config) {
        const elemento = document.createElement('div');
        elemento.className = `notificacao ${config.tipo}${config.urgente ? ' urgente' : ''}`;
        elemento.dataset.id = id;
        
        const icones = {
            success: '✅',
            warning: '⚠️',
            error: '❌',
            info: 'ℹ️'
        };

        const acoesBtns = config.acoes.map(acao => 
            `<button class="notificacao-btn ${acao.estilo || ''}" onclick="window.sistemaNotificacoes.executarAcao('${id}', ${JSON.stringify(acao).replace(/"/g, '&quot;')})">
                ${acao.texto}
            </button>`
        ).join('');

        elemento.innerHTML = `
            <div class="notificacao-header">
                <div style="display: flex; align-items: flex-start;">
                    <div class="notificacao-icon">${icones[config.tipo] || 'ℹ️'}</div>
                    <div class="notificacao-content">
                        ${config.titulo ? `<div class="notificacao-titulo">${config.titulo}</div>` : ''}
                        <div class="notificacao-mensagem">${config.mensagem}</div>
                    </div>
                </div>
                <button class="notificacao-close" onclick="window.sistemaNotificacoes.fechar('${id}')">&times;</button>
            </div>
            ${config.acoes.length > 0 ? `<div class="notificacao-acoes">${acoesBtns}</div>` : ''}
            ${config.autoClose && config.duracao > 0 ? `
                <div class="notificacao-progress">
                    <div class="notificacao-progress-bar"></div>
                </div>
            ` : ''}
        `;

        return elemento;
    }

    // Configurar auto-close com barra de progresso
    configurarAutoClose(elemento, duracao) {
        const progressBar = elemento.querySelector('.notificacao-progress-bar');
        if (progressBar) {
            progressBar.style.width = '100%';
            progressBar.style.transitionDuration = `${duracao}ms`;
            setTimeout(() => {
                progressBar.style.width = '0%';
            }, 10);
        }

        elemento._autoCloseTimeout = setTimeout(() => {
            this.fechar(elemento.dataset.id);
        }, duracao);
    }

    // Pausar auto-close
    pausarAutoClose(elemento) {
        if (elemento._autoCloseTimeout) {
            clearTimeout(elemento._autoCloseTimeout);
            const progressBar = elemento.querySelector('.notificacao-progress-bar');
            if (progressBar) {
                const computedWidth = window.getComputedStyle(progressBar).width;
                progressBar.style.width = computedWidth;
                progressBar.style.transitionDuration = '0ms';
            }
        }
    }

    // Retomar auto-close
    retomarAutoClose(elemento) {
        const progressBar = elemento.querySelector('.notificacao-progress-bar');
        if (progressBar) {
            const currentWidth = parseFloat(progressBar.style.width);
            const remainingTime = (currentWidth / 100) * this.configuracoes.duracao;
            
            if (remainingTime > 0) {
                progressBar.style.transitionDuration = `${remainingTime}ms`;
                progressBar.style.width = '0%';
                
                elemento._autoCloseTimeout = setTimeout(() => {
                    this.fechar(elemento.dataset.id);
                }, remainingTime);
            }
        }
    }

    // Fechar notificação
    fechar(id) {
        const notificacao = this.notificacoes.find(n => n.id === id);
        if (!notificacao) return;

        // Limpar timeout
        if (notificacao.elemento._autoCloseTimeout) {
            clearTimeout(notificacao.elemento._autoCloseTimeout);
        }

        // Animar saída
        notificacao.elemento.classList.add('hide');
        
        setTimeout(() => {
            if (notificacao.elemento.parentNode) {
                notificacao.elemento.parentNode.removeChild(notificacao.elemento);
            }
            this.notificacoes = this.notificacoes.filter(n => n.id !== id);
        }, 300);
    }

    // Limitar número de notificações
    limitarNotificacoes() {
        while (this.notificacoes.length >= this.configuracoes.maxNotificacoes) {
            const maisAntiga = this.notificacoes[0];
            this.fechar(maisAntiga.id);
        }
    }

    // Limpar todas as notificações
    limparTodas() {
        this.notificacoes.forEach(notificacao => {
            this.fechar(notificacao.id);
        });
    }

    // Executar ação da notificação
    executarAcao(notificacaoId, acao) {
        if (typeof acao.callback === 'function') {
            acao.callback();
        } else if (typeof acao.callback === 'string') {
            // Executar função global
            if (window[acao.callback]) {
                window[acao.callback]();
            }
        }

        if (acao.fecharAposAcao !== false) {
            this.fechar(notificacaoId);
        }
    }

    // Mostrar notificação desktop
    mostrarDesktop(config) {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;

        const notificacao = new Notification(config.titulo || 'Consultório Psicológico', {
            body: config.mensagem,
            icon: '/favicon.ico',
            tag: 'consultorio-' + Date.now()
        });

        if (config.duracao > 0) {
            setTimeout(() => notificacao.close(), config.duracao);
        }
    }

    // Tocar som da notificação
    tocarSom(tipo) {
        try {
            const audio = new Audio();
            const sons = {
                success: 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+TwxmEYCjSAzvXa8uFDDT5+wfLXvVkSFWm17OHQX1kVNWzR7uhWAQhUve3d3r1aEydfq+7w9OfBGhN5dF4+kJNLGkk9Q2Tz7v1e7lxUFUFK4uJlEzg=',
                warning: 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+TwxmEYCjSAzvXa8uFDDT5+wfLXvVkSFWm17OHQX1kVNWzR7uhWAQhUve3d3r1aEydfq+7w9OfBGhN5dF4+kJNLGkk9Q2Tz7v1e7lxUFUFK4uJlEzg=',
                error: 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+TwxmEYCjSAzvXa8uFDDT5+wfLXvVkSFWm17OHQX1kVNWzR7uhWAQhUve3d3r1aEydfq+7w9OfBGhN5dF4+kJNLGkk9Q2Tz7v1e7lxUFUFK4uJlEzg=',
                info: 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+TwxmEYCjSAzvXa8uFDDT5+wfLXvVkSFWm17OHQX1kVNWzR7uhWAQhUve3d3r1aEydfq+7w9OfBGhN5dF4+kJNLGkk9Q2Tz7v1e7lxUFUFK4uJlEzg='
            };
            
            audio.src = sons[tipo] || sons.info;
            audio.volume = 0.3;
            audio.play().catch(() => {}); // Ignorar erros de autoplay
        } catch (error) {
            console.warn('Erro ao tocar som da notificação:', error);
        }
    }

    // Verificar status updates
    async verificarStatusUpdates() {
        try {
            // Verificar mudanças no status dos prontuários
            const response = await fetch('/api/notificacoes/status-updates');
            if (response.ok) {
                const updates = await response.json();
                updates.forEach(update => {
                    this.mostrarStatusUpdate(update);
                });
            }
        } catch (error) {
            console.warn('Erro ao verificar status updates:', error);
        }
    }

    // Mostrar status update
    mostrarStatusUpdate(update) {
        const tipos = {
            'prontuario_validado': 'success',
            'consulta_agendada': 'info',
            'consulta_cancelada': 'warning',
            'paciente_chegou': 'info'
        };

        this.mostrar({
            tipo: tipos[update.tipo] || 'info',
            titulo: update.titulo,
            mensagem: update.mensagem,
            duracao: 6000,
            som: true,
            desktop: true
        });
    }

    // Verificar lembretes
    async verificarLembretes() {
        try {
            const response = await fetch('/api/notificacoes/lembretes');
            if (response.ok) {
                const lembretes = await response.json();
                lembretes.forEach(lembrete => {
                    this.mostrarLembrete(lembrete);
                });
            }
        } catch (error) {
            console.warn('Erro ao verificar lembretes:', error);
        }
    }

    // Mostrar lembrete
    mostrarLembrete(lembrete) {
        this.mostrar({
            tipo: 'warning',
            titulo: '⏰ Lembrete',
            mensagem: lembrete.mensagem,
            duracao: 0, // Não fechar automaticamente
            urgente: lembrete.urgente,
            som: true,
            desktop: true,
            acoes: [
                {
                    texto: 'OK',
                    callback: () => this.marcarLembreteVisto(lembrete.id)
                },
                ...(lembrete.acoes || [])
            ]
        });
    }

    // Marcar lembrete como visto
    async marcarLembreteVisto(lembreteId) {
        try {
            await fetch(`/api/notificacoes/lembretes/${lembreteId}/visto`, {
                method: 'POST'
            });
        } catch (error) {
            console.warn('Erro ao marcar lembrete como visto:', error);
        }
    }

    // Gerar ID único
    gerarId() {
        return 'notif_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    // Métodos de conveniência
    sucesso(mensagem, titulo = 'Sucesso', opcoes = {}) {
        return this.mostrar({
            tipo: 'success',
            titulo,
            mensagem,
            ...opcoes
        });
    }

    erro(mensagem, titulo = 'Erro', opcoes = {}) {
        return this.mostrar({
            tipo: 'error',
            titulo,
            mensagem,
            duracao: 8000,
            som: true,
            ...opcoes
        });
    }

    aviso(mensagem, titulo = 'Atenção', opcoes = {}) {
        return this.mostrar({
            tipo: 'warning',
            titulo,
            mensagem,
            ...opcoes
        });
    }

    info(mensagem, titulo = 'Informação', opcoes = {}) {
        return this.mostrar({
            tipo: 'info',
            titulo,
            mensagem,
            ...opcoes
        });
    }

    // Configurar sistema
    configurar(novasConfiguracoes) {
        this.configuracoes = { ...this.configuracoes, ...novasConfiguracoes };
    }
}

// Criar instância global
window.sistemaNotificacoes = new SistemaNotificacoes();

// Exportar para módulos ES6
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SistemaNotificacoes;
}