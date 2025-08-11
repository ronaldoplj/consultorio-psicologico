function scrollToContact() {
    document.getElementById('contact').scrollIntoView({
        behavior: 'smooth'
    });
}

document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('contactForm');
    
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const formData = new FormData(form);
        const data = Object.fromEntries(formData);
        
        if (!data.name || !data.email || !data.service) {
            alert('Por favor, preencha todos os campos obrigatórios.');
            return;
        }
        
        const message = `
Novo contato do site:

Nome: ${data.name}
E-mail: ${data.email}
Telefone: ${data.phone || 'Não informado'}
Tipo de site: ${data.service}
Mensagem: ${data.message || 'Não informado'}
        `;
        
        const whatsappNumber = '5511999999999';
        const whatsappMessage = encodeURIComponent(message);
        const whatsappURL = `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`;
        
        window.open(whatsappURL, '_blank');
        
        form.reset();
        alert('Redirecionando para WhatsApp para finalizar o contato!');
    });
    
    const navLinks = document.querySelectorAll('.nav-menu a');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            document.querySelector(targetId).scrollIntoView({
                behavior: 'smooth'
            });
        });
    });
    
    window.addEventListener('scroll', function() {
        const sections = document.querySelectorAll('section');
        const navLinks = document.querySelectorAll('.nav-menu a');
        
        let current = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop - 100;
            if (scrollY >= sectionTop) {
                current = section.getAttribute('id');
            }
        });
        
        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === '#' + current) {
                link.classList.add('active');
            }
        });
    });
    
    // Chat Widget Functionality
    const chatButton = document.getElementById('chatButton');
    const chatWindow = document.getElementById('chatWindow');
    const closeChat = document.getElementById('closeChat');
    const chatInput = document.getElementById('chatInput');
    const sendMessage = document.getElementById('sendMessage');
    const chatMessages = document.getElementById('chatMessages');
    
    // Toggle chat window
    chatButton.addEventListener('click', function() {
        chatWindow.classList.add('open');
    });
    
    closeChat.addEventListener('click', function() {
        chatWindow.classList.remove('open');
    });
    
    // Send message functionality
    function sendChatMessage() {
        const message = chatInput.value.trim();
        if (!message) return;
        
        // Add user message
        addMessage(message, 'user');
        chatInput.value = '';
        
        // Show typing indicator
        showTypingIndicator();
        
        // Simulate AI response
        setTimeout(() => {
            hideTypingIndicator();
            const aiResponse = generateAIResponse(message);
            addMessage(aiResponse, 'ai');
        }, 1500);
    }
    
    sendMessage.addEventListener('click', sendChatMessage);
    
    chatInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            sendChatMessage();
        }
    });
    
    function addMessage(content, type) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}-message`;
        
        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        messageContent.innerHTML = content;
        
        messageDiv.appendChild(messageContent);
        chatMessages.appendChild(messageDiv);
        
        // Scroll to bottom
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    
    function showTypingIndicator() {
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message ai-message typing-indicator';
        typingDiv.id = 'typingIndicator';
        typingDiv.innerHTML = `
            <div class="typing-dots">
                <span></span>
                <span></span>
                <span></span>
            </div>
        `;
        chatMessages.appendChild(typingDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    
    function hideTypingIndicator() {
        const typingIndicator = document.getElementById('typingIndicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }
    
    function generateAIResponse(userMessage) {
        const message = userMessage.toLowerCase();
        
        // Respostas baseadas em palavras-chave
        if (message.includes('preço') || message.includes('custo') || message.includes('valor') || message.includes('orçamento')) {
            return `💰 Os preços variam conforme o tipo de projeto:
            
            <strong>Site Institucional:</strong> R$ 1.500 - R$ 3.000
            <strong>E-commerce:</strong> R$ 3.500 - R$ 8.000
            <strong>Landing Page:</strong> R$ 800 - R$ 1.500
            
            Gostaria de um orçamento personalizado? Me conte mais sobre seu projeto! 😊`;
        }
        
        if (message.includes('prazo') || message.includes('tempo') || message.includes('demora') || message.includes('entregar')) {
            return `⏰ Os prazos típicos são:
            
            <strong>Site Institucional:</strong> 7-15 dias
            <strong>E-commerce:</strong> 15-30 dias
            <strong>Landing Page:</strong> 3-7 dias
            
            O prazo pode variar conforme a complexidade. Qual tipo de site você precisa?`;
        }
        
        if (message.includes('loja') || message.includes('e-commerce') || message.includes('vender') || message.includes('produtos')) {
            return `🛒 Nosso e-commerce inclui:
            
            • Sistema de pagamento (PIX, cartão, boleto)
            • Gestão de produtos e estoque
            • Painel administrativo
            • Design responsivo
            • Integração com correios
            • Relatórios de vendas
            
            Que tipo de produtos você quer vender?`;
        }
        
        if (message.includes('institucional') || message.includes('empresa') || message.includes('corporativo')) {
            return `🏢 Site institucional inclui:
            
            • Página inicial profissional
            • Sobre a empresa
            • Serviços/Produtos
            • Contato e localização
            • Blog (opcional)
            • Otimização SEO
            
            Qual é o ramo da sua empresa?`;
        }
        
        if (message.includes('landing') || message.includes('vendas') || message.includes('conversão')) {
            return `🎯 Nossa landing page é ideal para:
            
            • Capturar leads
            • Vender produtos específicos
            • Promover eventos
            • Campanhas publicitárias
            
            Design focado em conversão com call-to-actions estratégicos. Qual seu objetivo principal?`;
        }
        
        if (message.includes('seo') || message.includes('google') || message.includes('aparecer') || message.includes('busca')) {
            return `🚀 Nosso SEO inclui:
            
            • Otimização de palavras-chave
            • Meta tags otimizadas
            • Sitemap XML
            • URLs amigáveis
            • Velocidade otimizada
            • Conteúdo estruturado
            
            Isso ajuda seu site a aparecer no Google. Em que nicho você atua?`;
        }
        
        if (message.includes('responsivo') || message.includes('mobile') || message.includes('celular')) {
            return `📱 Todos nossos sites são 100% responsivos:
            
            • Adaptam automaticamente ao tamanho da tela
            • Funciona perfeitamente em celular, tablet e desktop
            • Touch-friendly para dispositivos móveis
            • Carregamento otimizado
            
            Hoje 70% dos acessos vêm do mobile!`;
        }
        
        if (message.includes('começar') || message.includes('contratar') || message.includes('fazer') || message.includes('desenvolver')) {
            return `🚀 Para começarmos seu projeto:
            
            1. Me conte sobre seu negócio
            2. Defina o tipo de site ideal
            3. Alinhamos expectativas e prazo
            4. Enviamos proposta detalhada
            
            Quer preencher nosso briefing ou prefere conversar por WhatsApp?`;
        }
        
        if (message.includes('diferencial') || message.includes('vantagem') || message.includes('porque') || message.includes('escolher')) {
            return `✨ Nossos diferenciais:
            
            • Desenvolvimento profissional e moderno
            • Suporte pós-entrega
            • Sites otimizados para Google
            • Design exclusivo para sua marca
            • Preços justos e transparentes
            • Entrega no prazo garantido
            
            Já atendemos mais de 100+ clientes satisfeitos!`;
        }
        
        // Resposta padrão
        const defaultResponses = [
            `Interessante! Para te ajudar melhor, me conte:
            
            • Que tipo de negócio você tem?
            • Qual objetivo do site?
            • Tem algum prazo específico?
            
            Assim posso dar sugestões mais precisas! 😊`,
            
            `Posso te ajudar com todas as dúvidas sobre desenvolvimento web!
            
            Alguns tópicos populares:
            • Tipos de sites e preços
            • Prazos de desenvolvimento  
            • Funcionalidades disponíveis
            • Como começar seu projeto
            
            O que gostaria de saber?`,
            
            `Ótima pergunta! Para dar a melhor resposta, preciso entender melhor seu projeto.
            
            Me fale sobre:
            • Seu ramo de atuação
            • Público-alvo
            • Objetivos com o site
            
            Assim posso sugerir a solução ideal! 🎯`
        ];
        
        return defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
    }
    
    // Calculator functionality
    let currentStep = 1;
    let calculatorData = {
        siteType: null,
        basePrice: 0,
        features: [],
        deadline: null,
        multiplier: 1
    };
    
    const steps = document.querySelectorAll('.calc-step');
    const prevBtn = document.getElementById('prevStep');
    const nextBtn = document.getElementById('nextStep');
    const generateBtn = document.getElementById('generateQuote');
    
    // Initialize calculator
    updateNavigationButtons();
    
    // Site type selection
    document.querySelectorAll('.calc-option').forEach(option => {
        option.addEventListener('click', function() {
            const step = this.closest('.calc-step').dataset.step;
            
            if (step === '1') {
                // Site type selection
                document.querySelectorAll('.calc-step[data-step="1"] .calc-option').forEach(opt => {
                    opt.classList.remove('selected');
                });
                this.classList.add('selected');
                
                calculatorData.siteType = this.dataset.value;
                calculatorData.basePrice = parseInt(this.dataset.price);
                
                updateSummary();
            } else if (step === '3') {
                // Deadline selection
                document.querySelectorAll('.calc-step[data-step="3"] .calc-option').forEach(opt => {
                    opt.classList.remove('selected');
                });
                this.classList.add('selected');
                
                calculatorData.deadline = this.dataset.value;
                calculatorData.multiplier = parseFloat(this.dataset.multiplier);
                
                updateSummary();
            }
        });
    });
    
    // Feature selection
    document.querySelectorAll('.feature-option input[type="checkbox"]').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const price = parseInt(this.dataset.price);
            
            if (this.checked) {
                calculatorData.features.push({
                    name: this.closest('.feature-option').querySelector('h4').textContent,
                    price: price
                });
            } else {
                calculatorData.features = calculatorData.features.filter(feature => 
                    feature.price !== price
                );
            }
            
            updateSummary();
        });
    });
    
    // Navigation
    nextBtn.addEventListener('click', function() {
        if (currentStep < 3) {
            currentStep++;
            showStep(currentStep);
        }
    });
    
    prevBtn.addEventListener('click', function() {
        if (currentStep > 1) {
            currentStep--;
            showStep(currentStep);
        }
    });
    
    generateBtn.addEventListener('click', function() {
        generateQuote();
    });
    
    function showStep(step) {
        steps.forEach(s => s.classList.remove('active'));
        document.querySelector(`[data-step="${step}"]`).classList.add('active');
        updateNavigationButtons();
    }
    
    function updateNavigationButtons() {
        prevBtn.style.display = currentStep === 1 ? 'none' : 'block';
        nextBtn.style.display = currentStep === 3 ? 'none' : 'block';
        generateBtn.style.display = currentStep === 3 ? 'block' : 'none';
        
        // Enable/disable next button based on selection
        if (currentStep === 1) {
            nextBtn.disabled = !calculatorData.siteType;
        } else if (currentStep === 3) {
            generateBtn.disabled = !calculatorData.deadline;
        } else {
            nextBtn.disabled = false;
        }
    }
    
    function updateSummary() {
        // Update type
        const typeNames = {
            institucional: 'Site Institucional',
            ecommerce: 'E-commerce',
            landing: 'Landing Page'
        };
        document.getElementById('selectedType').textContent = 
            calculatorData.siteType ? typeNames[calculatorData.siteType] : '-';
        
        // Update features
        const featuresText = calculatorData.features.length > 0 
            ? calculatorData.features.map(f => f.name).join(', ')
            : 'Nenhuma';
        document.getElementById('selectedFeatures').textContent = featuresText;
        
        // Update deadline
        const deadlineNames = {
            express: 'Express (até 7 dias)',
            normal: 'Normal (15-30 dias)',
            economico: 'Econômico (45-60 dias)'
        };
        document.getElementById('selectedDeadline').textContent = 
            calculatorData.deadline ? deadlineNames[calculatorData.deadline] : '-';
        
        // Calculate total
        let total = calculatorData.basePrice;
        calculatorData.features.forEach(feature => {
            total += feature.price;
        });
        total = Math.round(total * calculatorData.multiplier);
        
        document.getElementById('totalPrice').textContent = 
            total > 0 ? `R$ ${total.toLocaleString('pt-BR')}` : 'R$ 0';
        
        updateNavigationButtons();
    }
    
    function generateQuote() {
        const total = Math.round((calculatorData.basePrice + 
            calculatorData.features.reduce((sum, f) => sum + f.price, 0)) * 
            calculatorData.multiplier);
        
        const typeNames = {
            institucional: 'Site Institucional',
            ecommerce: 'E-commerce',
            landing: 'Landing Page'
        };
        
        const deadlineNames = {
            express: 'Express (até 7 dias)',
            normal: 'Normal (15-30 dias)',
            economico: 'Econômico (45-60 dias)'
        };
        
        const message = `
🎯 *ORÇAMENTO CALCULADO - RDR Soluções Tecnológicas*

*Tipo de Site:* ${typeNames[calculatorData.siteType]}
*Prazo:* ${deadlineNames[calculatorData.deadline]}

*Funcionalidades Extras:*
${calculatorData.features.length > 0 ? 
    calculatorData.features.map(f => `• ${f.name} (+R$ ${f.price})`).join('\n') : 
    '• Nenhuma funcionalidade extra'}

*💰 VALOR TOTAL: R$ ${total.toLocaleString('pt-BR')}*

_Valores aproximados. Orçamento final pode variar conforme requisitos específicos._

Gostaria de prosseguir com este projeto?
        `;
        
        const whatsappNumber = '5511999999999';
        const whatsappMessage = encodeURIComponent(message);
        const whatsappURL = `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`;
        
        window.open(whatsappURL, '_blank');
    }
    
    // Briefing Generator functionality
    let briefingStep = 1;
    let briefingData = {
        company: '',
        businessType: '',
        targetAudience: '',
        objectives: [],
        style: '',
        color: ''
    };
    
    const briefingSteps = document.querySelectorAll('.briefing-step');
    const prevBriefing = document.getElementById('prevBriefing');
    const nextBriefing = document.getElementById('nextBriefing');
    const generateBriefingBtn = document.getElementById('generateBriefing');
    const briefingContent = document.getElementById('briefingContent');
    
    // Initialize briefing
    updateBriefingNavigation();
    
    // Form inputs
    document.getElementById('companyName').addEventListener('input', function() {
        briefingData.company = this.value;
        updateBriefingPreview();
    });
    
    document.getElementById('businessType').addEventListener('change', function() {
        briefingData.businessType = this.value;
        updateBriefingPreview();
    });
    
    document.getElementById('targetAudience').addEventListener('change', function() {
        briefingData.targetAudience = this.value;
        updateBriefingPreview();
    });
    
    // Objectives checkboxes
    document.querySelectorAll('.checkbox-item input[type="checkbox"]').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            if (this.checked) {
                briefingData.objectives.push(this.value);
            } else {
                briefingData.objectives = briefingData.objectives.filter(obj => obj !== this.value);
            }
            updateBriefingPreview();
        });
    });
    
    // Style selection
    document.querySelectorAll('.style-option').forEach(option => {
        option.addEventListener('click', function() {
            document.querySelectorAll('.style-option').forEach(opt => {
                opt.classList.remove('selected');
            });
            this.classList.add('selected');
            briefingData.style = this.dataset.value;
            updateBriefingPreview();
        });
    });
    
    // Color selection
    document.querySelectorAll('.color-option').forEach(option => {
        option.addEventListener('click', function() {
            document.querySelectorAll('.color-option').forEach(opt => {
                opt.classList.remove('selected');
            });
            this.classList.add('selected');
            briefingData.color = this.dataset.value;
            updateBriefingPreview();
        });
    });
    
    // Briefing navigation
    nextBriefing.addEventListener('click', function() {
        if (briefingStep < 3) {
            briefingStep++;
            showBriefingStep(briefingStep);
        }
    });
    
    prevBriefing.addEventListener('click', function() {
        if (briefingStep > 1) {
            briefingStep--;
            showBriefingStep(briefingStep);
        }
    });
    
    generateBriefingBtn.addEventListener('click', function() {
        generateFullBriefing();
    });
    
    function showBriefingStep(step) {
        briefingSteps.forEach(s => s.classList.remove('active'));
        document.querySelector(`.briefing-step[data-step="${step}"]`).classList.add('active');
        updateBriefingNavigation();
    }
    
    function updateBriefingNavigation() {
        prevBriefing.style.display = briefingStep === 1 ? 'none' : 'block';
        nextBriefing.style.display = briefingStep === 3 ? 'none' : 'block';
        generateBriefingBtn.style.display = briefingStep === 3 ? 'block' : 'none';
    }
    
    function updateBriefingPreview() {
        const businessTypes = {
            comercio: 'Comércio/Varejo',
            servicos: 'Serviços',
            industria: 'Indústria',
            tecnologia: 'Tecnologia',
            saude: 'Saúde/Medicina',
            educacao: 'Educação',
            alimentacao: 'Alimentação',
            beleza: 'Beleza/Estética',
            advocacia: 'Advocacia',
            construcao: 'Construção',
            outro: 'Outro'
        };
        
        const audiences = {
            jovens: 'Jovens (18-25 anos)',
            adultos: 'Adultos (26-45 anos)',
            maduros: 'Maduros (46+ anos)',
            empresas: 'Empresas/B2B',
            geral: 'Público geral'
        };
        
        const objectiveNames = {
            vendas: 'Aumentar vendas online',
            leads: 'Gerar leads/contatos',
            credibilidade: 'Aumentar credibilidade',
            informacao: 'Informar sobre produtos/serviços',
            suporte: 'Oferecer suporte aos clientes',
            marca: 'Fortalecer a marca'
        };
        
        if (briefingData.company || briefingData.businessType || briefingData.targetAudience) {
            let content = '<h4>📋 Briefing Preliminar</h4>';
            
            if (briefingData.company) {
                content += `<p><strong>Empresa:</strong> ${briefingData.company}</p>`;
            }
            
            if (briefingData.businessType) {
                content += `<p><strong>Ramo:</strong> ${businessTypes[briefingData.businessType]}</p>`;
            }
            
            if (briefingData.targetAudience) {
                content += `<p><strong>Público-alvo:</strong> ${audiences[briefingData.targetAudience]}</p>`;
            }
            
            if (briefingData.objectives.length > 0) {
                content += '<h4>🎯 Objetivos</h4><ul>';
                briefingData.objectives.forEach(obj => {
                    content += `<li>${objectiveNames[obj]}</li>`;
                });
                content += '</ul>';
            }
            
            if (briefingData.style) {
                content += `<p><strong>Estilo Visual:</strong> ${briefingData.style.charAt(0).toUpperCase() + briefingData.style.slice(1)}</p>`;
            }
            
            if (briefingData.color) {
                content += `<p><strong>Cor Principal:</strong> ${briefingData.color.charAt(0).toUpperCase() + briefingData.color.slice(1)}</p>`;
            }
            
            briefingContent.innerHTML = content;
        }
    }
    
    function generateFullBriefing() {
        const businessTypes = {
            comercio: 'Comércio/Varejo',
            servicos: 'Serviços',
            industria: 'Indústria',
            tecnologia: 'Tecnologia',
            saude: 'Saúde/Medicina',
            educacao: 'Educação',
            alimentacao: 'Alimentação',
            beleza: 'Beleza/Estética',
            advocacia: 'Advocacia',
            construcao: 'Construção',
            outro: 'Outro'
        };
        
        const audiences = {
            jovens: 'Jovens (18-25 anos)',
            adultos: 'Adultos (26-45 anos)',
            maduros: 'Maduros (46+ anos)',
            empresas: 'Empresas/B2B',
            geral: 'Público geral'
        };
        
        const objectiveNames = {
            vendas: 'Aumentar vendas online',
            leads: 'Gerar leads/contatos',
            credibilidade: 'Aumentar credibilidade',
            informacao: 'Informar sobre produtos/serviços',
            suporte: 'Oferecer suporte aos clientes',
            marca: 'Fortalecer a marca'
        };
        
        // Generate AI-powered recommendations
        const recommendations = generateRecommendations(briefingData);
        
        const fullBriefing = `
📋 *BRIEFING COMPLETO - ${briefingData.company || 'Projeto'}*

*1. INFORMAÇÕES BÁSICAS*
• Empresa: ${briefingData.company || 'Não informado'}
• Ramo: ${businessTypes[briefingData.businessType] || 'Não informado'}
• Público-alvo: ${audiences[briefingData.targetAudience] || 'Não informado'}

*2. OBJETIVOS DO PROJETO*
${briefingData.objectives.length > 0 ? 
    briefingData.objectives.map(obj => `• ${objectiveNames[obj]}`).join('\n') : 
    '• Não especificados'}

*3. DESIGN E VISUAL*
• Estilo: ${briefingData.style ? briefingData.style.charAt(0).toUpperCase() + briefingData.style.slice(1) : 'Não definido'}
• Cor principal: ${briefingData.color ? briefingData.color.charAt(0).toUpperCase() + briefingData.color.slice(1) : 'Não definida'}

*4. RECOMENDAÇÕES DA IA*
${recommendations}

*5. PRÓXIMOS PASSOS*
• Análise detalhada dos requisitos
• Criação de wireframes
• Desenvolvimento do layout
• Implementação e testes

_Briefing gerado automaticamente pela IA da RDR Soluções Tecnológicas_
        `;
        
        // Update preview
        briefingContent.innerHTML = `
            <div class="highlight">
                <strong>✅ Briefing Completo Gerado!</strong><br>
                Seu briefing personalizado foi criado com base nas informações fornecidas.
            </div>
            <pre style="white-space: pre-wrap; font-family: Arial, sans-serif; font-size: 0.9rem;">${fullBriefing}</pre>
        `;
        
        // Send to WhatsApp
        const whatsappNumber = '5511999999999';
        const whatsappMessage = encodeURIComponent(fullBriefing);
        const whatsappURL = `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`;
        
        setTimeout(() => {
            if (confirm('Briefing gerado! Deseja enviar para nosso WhatsApp para prosseguir com o projeto?')) {
                window.open(whatsappURL, '_blank');
            }
        }, 1000);
    }
    
    function generateRecommendations(data) {
        let recommendations = [];
        
        // Business type recommendations
        const businessRecs = {
            comercio: 'E-commerce com catálogo de produtos, carrinho de compras e sistema de pagamento integrado.',
            servicos: 'Site institucional com formulário de contato, depoimentos de clientes e agenda online.',
            tecnologia: 'Site moderno com blog técnico, portfólio de produtos e área de suporte.',
            saude: 'Site profissional com agenda online, informações sobre tratamentos e certificações.',
            educacao: 'Plataforma com cursos online, área do aluno e sistema de inscrições.',
            alimentacao: 'Site com cardápio digital, delivery online e sistema de reservas.',
            beleza: 'Site elegante com galeria de trabalhos, agendamento online e promoções.',
            advocacia: 'Site institucional com áreas de atuação, artigos jurídicos e formulário de consulta.',
            construcao: 'Portfólio de obras, orçamento online e certificações da empresa.',
            industria: 'Site corporativo com catálogo industrial, certificações e contato B2B.'
        };
        
        if (data.businessType && businessRecs[data.businessType]) {
            recommendations.push(businessRecs[data.businessType]);
        }
        
        // Objective-based recommendations
        if (data.objectives.includes('vendas')) {
            recommendations.push('Implementar call-to-actions estratégicos e checkout otimizado.');
        }
        
        if (data.objectives.includes('leads')) {
            recommendations.push('Criar landing pages focadas em conversão e formulários otimizados.');
        }
        
        if (data.objectives.includes('credibilidade')) {
            recommendations.push('Adicionar depoimentos, certificações e cases de sucesso.');
        }
        
        // Style-based recommendations
        const styleRecs = {
            moderno: 'Design clean com gradientes, animações suaves e tipografia moderna.',
            classico: 'Layout tradicional com cores sóbrias e elementos elegantes.',
            minimalista: 'Interface limpa com muito espaço em branco e foco no essencial.',
            criativo: 'Design inovador com elementos interativos e visual impactante.'
        };
        
        if (data.style && styleRecs[data.style]) {
            recommendations.push(styleRecs[data.style]);
        }
        
        return recommendations.length > 0 ? 
            recommendations.map(rec => `• ${rec}`).join('\n') : 
            '• Análise mais detalhada será feita durante o desenvolvimento.';
    }
    
    // Portfolio Slider functionality
    let currentSlide = 0;
    const portfolioTrack = document.querySelector('.portfolio-track');
    const portfolioItems = document.querySelectorAll('.portfolio-item');
    const totalSlides = Math.ceil(portfolioItems.length / 3);
    const dots = document.querySelectorAll('.dot');
    const prevSlideBtn = document.getElementById('prevSlide');
    const nextSlideBtn = document.getElementById('nextSlide');
    
    // Initialize slider
    updateSlider();
    
    // Auto-slide every 5 seconds
    let autoSlide = setInterval(() => {
        currentSlide = (currentSlide + 1) % totalSlides;
        updateSlider();
    }, 5000);
    
    // Navigation buttons
    nextSlideBtn.addEventListener('click', () => {
        clearInterval(autoSlide);
        currentSlide = (currentSlide + 1) % totalSlides;
        updateSlider();
        startAutoSlide();
    });
    
    prevSlideBtn.addEventListener('click', () => {
        clearInterval(autoSlide);
        currentSlide = currentSlide === 0 ? totalSlides - 1 : currentSlide - 1;
        updateSlider();
        startAutoSlide();
    });
    
    // Dots navigation
    dots.forEach((dot, index) => {
        dot.addEventListener('click', () => {
            clearInterval(autoSlide);
            currentSlide = index;
            updateSlider();
            startAutoSlide();
        });
    });
    
    // Filter functionality
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Update active filter button
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Filter items
            const filter = btn.dataset.filter;
            portfolioItems.forEach(item => {
                if (filter === 'all' || item.dataset.category === filter) {
                    item.style.display = 'block';
                } else {
                    item.style.display = 'none';
                }
            });
            
            // Reset slider
            currentSlide = 0;
            updateSlider();
        });
    });
    
    // Touch/swipe support for mobile
    let startX = 0;
    let endX = 0;
    
    portfolioTrack.addEventListener('touchstart', (e) => {
        startX = e.touches[0].clientX;
    });
    
    portfolioTrack.addEventListener('touchend', (e) => {
        endX = e.changedTouches[0].clientX;
        handleSwipe();
    });
    
    function handleSwipe() {
        const swipeThreshold = 50;
        const diff = startX - endX;
        
        if (Math.abs(diff) > swipeThreshold) {
            clearInterval(autoSlide);
            if (diff > 0) {
                // Swipe left - next slide
                currentSlide = (currentSlide + 1) % totalSlides;
            } else {
                // Swipe right - prev slide
                currentSlide = currentSlide === 0 ? totalSlides - 1 : currentSlide - 1;
            }
            updateSlider();
            startAutoSlide();
        }
    }
    
    function updateSlider() {
        const translateX = -currentSlide * 100;
        portfolioTrack.style.transform = `translateX(${translateX}%)`;
        
        // Update dots
        dots.forEach((dot, index) => {
            dot.classList.toggle('active', index === currentSlide);
        });
    }
    
    function startAutoSlide() {
        autoSlide = setInterval(() => {
            currentSlide = (currentSlide + 1) % totalSlides;
            updateSlider();
        }, 5000);
    }
    
    // Pause auto-slide on hover
    const portfolioSlider = document.querySelector('.portfolio-slider');
    portfolioSlider.addEventListener('mouseenter', () => {
        clearInterval(autoSlide);
    });
    
    portfolioSlider.addEventListener('mouseleave', () => {
        startAutoSlide();
    });
    
    // Mobile menu functionality
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const navMenu = document.getElementById('navMenu');
    
    mobileMenuBtn.addEventListener('click', () => {
        mobileMenuBtn.classList.toggle('active');
        navMenu.classList.toggle('active');
    });
    
    // Close mobile menu when clicking on a link
    document.querySelectorAll('.nav-menu a').forEach(link => {
        link.addEventListener('click', function(e) {
            // Close mobile menu
            mobileMenuBtn.classList.remove('active');
            navMenu.classList.remove('active');
            
            const href = this.getAttribute('href');
            if (href === '#calculator') {
                e.preventDefault();
                document.getElementById('calculator').scrollIntoView({
                    behavior: 'smooth'
                });
            } else if (href === '#briefing') {
                e.preventDefault();
                document.getElementById('briefing').scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });
    
    // Close mobile menu when clicking outside
    document.addEventListener('click', (e) => {
        if (!navMenu.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
            mobileMenuBtn.classList.remove('active');
            navMenu.classList.remove('active');
        }
    });
});