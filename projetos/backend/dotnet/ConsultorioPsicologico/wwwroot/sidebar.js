// Funcionalidade de sidebar colapsável

// Função para colapsar/expandir sidebar
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const main = document.querySelector('.main-content');
    const toggleBtn = document.getElementById('sidebarToggle');
    const sidebarTitle = document.querySelector('.sidebar-title');
    
    if (!sidebar || !main) return;
    
    sidebar.classList.toggle('collapsed');
    main.classList.toggle('collapsed');
    
    // Atualizar ícone do botão
    if (sidebar.classList.contains('collapsed')) {
        if (toggleBtn) toggleBtn.innerHTML = '<i class="fas fa-chevron-right"></i>';
        if (sidebarTitle) sidebarTitle.style.display = 'none';
        
        // Esconder textos dos links, manter apenas ícones
        document.querySelectorAll('.sidebar .nav-link').forEach(link => {
            const textNodes = [...link.childNodes].filter(node => 
                node.nodeType === Node.TEXT_NODE && node.textContent.trim()
            );
            textNodes.forEach(node => node.style.display = 'none');
        });
    } else {
        if (toggleBtn) toggleBtn.innerHTML = '<i class="fas fa-bars"></i>';
        if (sidebarTitle) sidebarTitle.style.display = 'block';
        
        // Mostrar textos dos links
        document.querySelectorAll('.sidebar .nav-link').forEach(link => {
            const textNodes = [...link.childNodes].filter(node => 
                node.nodeType === Node.TEXT_NODE && node.textContent.trim()
            );
            textNodes.forEach(node => node.style.display = '');
        });
    }
}

// Adicionar o cabeçalho da sidebar quando a página carregar
document.addEventListener('DOMContentLoaded', function() {
    const sidebar = document.querySelector('.sidebar .position-sticky');
    if (sidebar) {
        // Adicionar cabeçalho se não existir
        if (!sidebar.querySelector('.sidebar-header')) {
            const header = document.createElement('div');
            header.className = 'sidebar-header d-flex justify-content-between align-items-center mb-3 px-3';
            header.innerHTML = `
                <h6 class="sidebar-title mb-0">Menu</h6>
                <button class="btn btn-sm btn-outline-secondary" onclick="toggleSidebar()" id="sidebarToggle">
                    <i class="fas fa-bars"></i>
                </button>
            `;
            sidebar.insertBefore(header, sidebar.firstChild);
        }
    }
});