// --- ESTADO GLOBAL ---
let state = {
    config: {},
    reservations: [],
    selectedNumbers: []
};
let adminAuthPassword = ''; // Guardamos a senha na sessão para não pedir toda hora
let adminSessionStartTime = null; // Tempo em que a sessão começou
const ADMIN_SESSION_DURATION = 30 * 60 * 1000; // 30 minutos em milissegundos

// --- COMUNICAÇÃO COM O BACKEND ---
async function fetchData() {
    try {
        const res = await fetch('api.php?action=get_data');
        const data = await res.json();
        state.config = data.config;
        state.reservations = data.reservations;
    } catch (e) {
        console.error("Erro ao carregar dados", e);
    }
}

// Função para verificar se a sessão administrativa ainda é válida
function isAdminSessionValid() {
    if (!adminAuthPassword || !adminSessionStartTime) {
        return false;
    }

    const now = new Date().getTime();
    return (now - adminSessionStartTime) < ADMIN_SESSION_DURATION;
}

// Função para iniciar uma nova sessão administrativa
function startAdminSession(password) {
    adminAuthPassword = password;
    adminSessionStartTime = new Date().getTime();
}

// Função para encerrar a sessão administrativa
function endAdminSession() {
    adminAuthPassword = '';
    adminSessionStartTime = null;
}

async function callAdminApi(subAction, extraData = {}) {
    // Verificar se a sessão ainda é válida
    if (!isAdminSessionValid()) {
        endAdminSession();
        alert("Sua sessão expirou. Faça login novamente.");
        window.location.hash = '#home';
        return null;
    }

    const res = await fetch('api.php?action=admin_action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            password: adminAuthPassword,
            subAction,
            ...extraData
        })
    });
    if (res.status === 401) {
        endAdminSession(); // Reseta senha se estiver errada
        alert("Sua sessão expirou ou a senha está incorreta.");
        window.location.hash = '#home';
        return null;
    }
    return await res.json();
}

// --- UTILITÁRIOS ---
function formatCurrency(val) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
}

function formatPhone(value) {
    const numbers = value.replace(/\D/g, '');
    let formatted = numbers;
    if (numbers.length > 0) formatted = '(' + numbers;
    if (numbers.length > 2) formatted = '(' + numbers.slice(0, 2) + ') ' + numbers.slice(2);
    if (numbers.length > 7) formatted = '(' + numbers.slice(0, 2) + ') ' + numbers.slice(2, 7) + '.' + numbers.slice(7, 11);
    return formatted;
}

// --- ROTEADOR ---
window.addEventListener('hashchange', router);
window.addEventListener('load', async () => {
    await fetchData();
    router();
});

async function router() {
    const hash = window.location.hash || '#home';
    const app = document.getElementById('app');

    // Se a rifa acabou, redireciona para resultado a menos que seja admin
    if (state.config.isFinished && hash !== '#admin' && hash !== '#resultado') {
        window.location.hash = '#resultado';
        return;
    }

    if (hash === '#admin') {
        // Se não tem sessão válida, pedir senha
        if (!isAdminSessionValid()) {
            endAdminSession(); // Certificar-se de que não há sessão residual
            const pass = prompt("Digite a senha do administrador:");
            if (!pass) {
                window.location.hash = '#home';
                return;
            }

            // Verificar a senha antes de iniciar a sessão
            const isValid = await verifyAdminPassword(pass);
            if (!isValid) {
                alert("Senha incorreta!");
                window.location.hash = '#home';
                return;
            }

            startAdminSession(pass);
        }
        renderAdmin();
    } else if (hash === '#resultado') {
        renderResult();
    } else {
        renderCustomer();
    }

    if (window.lucide) window.lucide.createIcons();
}

// --- TELA DO CLIENTE ---
function renderCustomer() {
    const app = document.getElementById('app');
    const total = state.selectedNumbers.length * (state.config.pricePerNumber || 0);

    app.innerHTML = `
        <div class="max-w-4xl mx-auto px-4 py-8 animate-fade-in">
            <section class="mb-12 text-center">
                <div class="inline-block bg-orange-600 text-white px-6 py-2 -rotate-2 font-black text-4xl mb-2 shadow-lg">RIFA</div>
                <div class="inline-block bg-white text-black px-4 py-1 rotate-1 font-bold text-2xl mb-6 shadow-md">digital</div>
                
                <div class="relative rounded-3xl overflow-hidden shadow-2xl mb-8 border-4 border-gray-800">
                    <img src="${state.config.prizeImage}" class="w-full h-80 object-cover" />
                    <div class="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent flex flex-col justify-end p-8 text-left">
                        <h1 class="text-3xl font-extrabold text-white mb-2">${state.config.prizeName}</h1>
                        <p class="text-orange-400 font-bold text-xl uppercase tracking-wider">Ponto: ${formatCurrency(state.config.pricePerNumber)}</p>
                    </div>
                </div>
            </section>

            <div class="grid md:grid-cols-3 gap-8">
                <div class="md:col-span-2">
                    <div class="bg-gray-800 p-6 rounded-3xl border border-gray-700 shadow-xl">
                        <h3 class="text-xl font-bold mb-6 flex items-center gap-2">
                            <i data-lucide="ticket" class="text-orange-500"></i> Escolha seus números
                        </h3>
                        <div class="bg-orange-600 p-4 rounded-3xl shadow-inner">
                            <div class="grid grid-cols-5 sm:grid-cols-10 gap-2">
                                ${generateGridHtml()}
                            </div>
                        </div>
                    </div>
                </div>

                <div class="space-y-6">
                    <div class="bg-gray-800 p-6 rounded-3xl border border-gray-700 shadow-xl sticky top-8">
                        <h3 class="text-lg font-bold mb-4 border-b border-gray-700 pb-2">Seu Carrinho</h3>
                        <div class="space-y-3 mb-6">
                            <div class="flex justify-between text-gray-400">
                                <span>Pontos:</span>
                                <span class="text-white font-mono font-bold">${state.selectedNumbers.length}</span>
                            </div>
                            <div class="flex justify-between items-center pt-3 border-t border-gray-700">
                                <span class="text-xl font-bold">Total:</span>
                                <span class="text-3xl font-black text-lime-400">${formatCurrency(total)}</span>
                            </div>
                        </div>

                        <form id="reservation-form" class="space-y-4">
                            <input type="text" id="client-name" placeholder="Seu Nome Completo" required class="w-full bg-gray-900 border border-gray-700 rounded-xl py-3 px-4 focus:ring-2 focus:ring-orange-500 outline-none">
                            <input type="tel" id="client-phone" placeholder="(00) 00000.0000" required class="w-full bg-gray-900 border border-gray-700 rounded-xl py-3 px-4 focus:ring-2 focus:ring-orange-500 outline-none">
                            <button type="submit" class="w-full bg-orange-600 hover:bg-orange-500 text-white font-black py-4 rounded-xl shadow-lg transition-all">
                                RESERVAR AGORA
                            </button>
                        </form>
                        
                        ${state.config.pixKey ? `
                        <div class="mt-6 pt-6 border-t border-gray-700 text-center animate-fade-in">
                            <p class="text-sm font-bold text-gray-400 mb-2 uppercase tracking-wide">Pagamento via PIX</p>
                            <button onclick="copyPixKey()" class="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 rounded-xl border border-gray-600 flex items-center justify-center gap-2 group transition-all">
                                <i data-lucide="copy" class="w-4 h-4 group-hover:scale-110 transition-transform"></i> COPIAR CHAVE PIX
                            </button>
                            <div class="mt-2 bg-gray-900/50 p-2 rounded-lg text-xs font-mono text-gray-400 break-all select-all border border-gray-700/50">
                                ${state.config.pixKey}
                            </div>
                        </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        </div>
    `;
    setupCustomerEvents();
}

function generateGridHtml() {
    let html = '';
    for (let i = 1; i <= 100; i++) {
        const isSelected = state.selectedNumbers.includes(i);
        const reservation = state.reservations.find(r => r.numbers.includes(i));
        let status = 'available';
        if (isSelected) status = 'selecting';
        else if (reservation) status = reservation.status;

        const disabled = (status === 'reserved' || status === 'paid') ? 'disabled' : '';
        html += `<button data-num="${i}" ${disabled} class="grid-button ${status} aspect-square flex items-center justify-center text-sm font-bold rounded-lg transition-all duration-200">${i}</button>`;
    }
    return html;
}

function setupCustomerEvents() {
    document.querySelectorAll('.grid-button').forEach(btn => {
        btn.onclick = () => {
            const num = parseInt(btn.dataset.num);
            if (state.selectedNumbers.includes(num)) {
                state.selectedNumbers = state.selectedNumbers.filter(n => n !== num);
            } else {
                state.selectedNumbers.push(num);
            }
            renderCustomer();
        };
    });

    const phoneInput = document.getElementById('client-phone');
    if (phoneInput) phoneInput.oninput = (e) => e.target.value = formatPhone(e.target.value);

    const form = document.getElementById('reservation-form');
    if (form) {
        form.onsubmit = async (e) => {
            e.preventDefault();
            if (state.selectedNumbers.length === 0) return alert('Por favor, escolha pelo menos um número.');

            const reservation = {
                id: Date.now().toString(),
                name: document.getElementById('client-name').value,
                phone: document.getElementById('client-phone').value,
                numbers: [...state.selectedNumbers],
                status: 'reserved',
                createdAt: new Date().toISOString()
            };

            const res = await fetch('api.php?action=reserve', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reservation })
            });

            if (res.ok) {
                state.selectedNumbers = [];
                await fetchData();
                alert('Reserva concluída! Fale com o administrador para confirmar o pagamento.');
                renderCustomer();
            } else {
                const err = await res.json();
                alert('Erro: ' + err.error);
                location.reload();
            }
        };
    }
}

// Função para copiar chave PIX
window.copyPixKey = function () {
    if (!state.config.pixKey) return;

    // Tenta usar a Clipboard API moderna
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(state.config.pixKey)
            .then(() => alert("Chave PIX copiada para a área de transferência!"))
            .catch(() => prompt("Copie a chave PIX:", state.config.pixKey)); // Fallback manual
    } else {
        // Fallback antigo
        const tempInput = document.createElement("input");
        tempInput.value = state.config.pixKey;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
        alert("Chave PIX copiada!");
    }
};

// --- TELA ADMIN ---
function renderAdmin() {
    const app = document.getElementById('app');
    const totalSales = state.reservations
        .filter(r => r.status === 'paid')
        .reduce((acc, curr) => acc + (curr.numbers.length * state.config.pricePerNumber), 0);

    app.innerHTML = `
        <div class="max-w-5xl mx-auto px-4 py-8 animate-fade-in">
            <header class="flex flex-col md:flex-row justify-between items-center mb-10 gap-4">
                <h1 class="text-3xl font-black flex items-center gap-2"><i data-lucide="shield-check" class="text-orange-500"></i> Gestão Admin</h1>
                <div class="flex gap-2">
                    <div class="bg-gray-800 px-6 py-3 rounded-2xl border border-gray-700 text-center">
                        <p class="text-xs text-gray-500 uppercase">Arrecadação</p>
                        <p class="text-2xl font-black text-lime-400">${formatCurrency(totalSales)}</p>
                    </div>
                    <button onclick="logoutAdmin()" class="bg-red-600 hover:bg-red-500 text-white p-3 rounded-2xl font-bold flex items-center justify-center">
                        <i data-lucide="log-out" class="w-5 h-5"></i>
                    </button>
                </div>
            </header>

            <div class="grid lg:grid-cols-3 gap-8">
                <div class="lg:col-span-2 space-y-4">
                    <h2 class="text-xl font-bold">Reservas dos Clientes</h2>
                    ${state.reservations.length === 0 ? '<p class="text-gray-500">Nenhuma reserva encontrada.</p>' : ''}
                    ${state.reservations.map(res => `
                        <div class="bg-gray-800 p-5 rounded-2xl border border-gray-700 flex flex-col md:flex-row justify-between items-center gap-4">
                            <div class="text-center md:text-left">
                                <h3 class="font-bold text-lg">${res.name} ${res.status === 'paid' ? '✅' : '⏳'}</h3>
                                <p class="text-gray-400 text-sm">${res.phone}</p>
                                <div class="flex flex-wrap gap-1 mt-2 justify-center md:justify-start">
                                    ${res.numbers.map(n => `<span class="bg-gray-700 px-2 py-0.5 rounded text-xs">${n}</span>`).join('')}
                                </div>
                            </div>
                            <div class="flex gap-2">
                                ${res.status !== 'paid' ? `<button onclick="adminAction('pay', '${res.id}')" class="bg-emerald-600 p-2 rounded-lg text-xs font-bold px-4">PAGO</button>` : ''}
                                <button onclick="shareWhatsApp('${res.id}')" class="bg-blue-600 p-2 rounded-lg text-xs font-bold px-4">ENVIAR</button>
                                <button onclick="adminAction('delete', '${res.id}')" class="bg-red-600/20 text-red-500 p-2 rounded-lg text-xs font-bold px-4">EXCLUIR</button>
                            </div>
                        </div>
                    `).join('')}
                </div>

                <div class="space-y-6">
                    <div class="bg-gray-800 p-6 rounded-3xl border border-gray-700">
                        <h3 class="font-bold mb-4">Configurações do Prêmio</h3>
                        <form id="prize-config-form" class="space-y-4">
                            <div>
                                <label class="block text-sm font-medium text-gray-400 mb-1">Nome do Prêmio</label>
                                <input type="text" id="prize-name" value="${state.config.prizeName || ''}" class="w-full bg-gray-900 border border-gray-700 rounded-xl py-2 px-3 focus:ring-2 focus:ring-orange-500 outline-none">
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-400 mb-1">Preço por Ponto</label>
                                <input type="number" id="prize-price" value="${state.config.pricePerNumber || 0}" min="0" step="0.01" class="w-full bg-gray-900 border border-gray-700 rounded-xl py-2 px-3 focus:ring-2 focus:ring-orange-500 outline-none">
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-400 mb-1">Chave Pix (Recebedor)</label>
                                <input type="text" id="prize-pix-key" value="${state.config.pixKey || ''}" placeholder="CPF, Email, Telefone ou Aleatória" class="w-full bg-gray-900 border border-gray-700 rounded-xl py-2 px-3 focus:ring-2 focus:ring-orange-500 outline-none">
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-400 mb-1">Enviar Imagem do Prêmio</label>
                                <input type="file" id="prize-image-upload" accept="image/*" class="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-gray-700 file:text-gray-300 hover:file:bg-gray-600">
                                <div id="upload-preview" class="mt-2"></div>
                            </div>
                            
                            <button type="submit" class="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-2 rounded-lg">
                                Salvar Configurações
                            </button>
                        </form>
                    </div>
                    
                    <div class="bg-gray-800 p-6 rounded-3xl border border-gray-700">
                        <h3 class="font-bold mb-4">Print da Situação</h3>
                        <div id="print-area">
                            <div class="grid grid-cols-10 gap-1 bg-orange-600 p-2 rounded-xl">
                                ${generateGridHtml()}
                            </div>
                        </div>
                    </div>
                    
                    <div class="bg-gray-800 p-6 rounded-3xl border border-gray-700">
                        <h3 class="font-bold mb-4">Convite</h3>
                        <p class="text-sm text-gray-400 mb-4">Compartilhe o estado atual da rifa</p>
                        <button onclick="generateInvitation()" class="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2">
                            <i data-lucide="send"></i> Enviar Convite
                        </button>
                    </div>
                    
                    <div class="bg-gray-800 p-6 rounded-3xl border border-gray-700">
                        <h3 class="font-bold mb-4">Alterar Senha</h3>
                        <form id="change-password-form" class="space-y-3">
                            <input type="password" id="current-password" placeholder="Senha atual" required class="w-full bg-gray-900 border border-gray-700 rounded-xl py-2 px-3 text-sm focus:ring-2 focus:ring-orange-500 outline-none">
                            <input type="password" id="new-password" placeholder="Nova senha" required class="w-full bg-gray-900 border border-gray-700 rounded-xl py-2 px-3 text-sm focus:ring-2 focus:ring-orange-500 outline-none">
                            <input type="password" id="confirm-password" placeholder="Confirme a nova senha" required class="w-full bg-gray-900 border border-gray-700 rounded-xl py-2 px-3 text-sm focus:ring-2 focus:ring-orange-500 outline-none">
                            <button type="submit" class="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-2 rounded-lg text-sm">ALTERAR SENHA</button>
                        </form>
                    </div>
                    
                    <button onclick="finishRafflePrompt()" class="w-full bg-orange-600 p-4 rounded-xl font-bold">REALIZAR SORTEIO</button>
                    <button onclick="window.location.hash='#home'; location.reload()" class="w-full bg-gray-700 hover:bg-gray-600 text-white p-3 rounded-xl font-bold flex items-center justify-center gap-2">
                        <i data-lucide="home"></i> VOLTAR PARA TELA INICIAL
                    </button>
                    <button onclick="adminAction('reset')" class="w-full text-red-500 text-xs opacity-50">Resetar Sistema</button>
                </div>
            </div>
        </div>
    `;

    // Adicionar evento para formulário de alteração de senha
    const passwordForm = document.getElementById('change-password-form');
    if (passwordForm) {
        passwordForm.onsubmit = async (e) => {
            e.preventDefault();

            const currentPassword = document.getElementById('current-password').value;
            const newPassword = document.getElementById('new-password').value;
            const confirmPassword = document.getElementById('confirm-password').value;

            if (newPassword !== confirmPassword) {
                alert('As senhas não coincidem!');
                return;
            }

            if (newPassword.length < 6) {
                alert('A nova senha deve ter pelo menos 6 caracteres!');
                return;
            }

            // Chamar API diretamente para tratamento específico de erro
            const res = await fetch('api.php?action=admin_action', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    password: adminAuthPassword,
                    subAction: 'change_password',
                    currentPassword: currentPassword,
                    newPassword: newPassword
                })
            });

            if (res.status === 401) {
                endAdminSession();
                alert('Sua sessão expirou. Faça login novamente.');
                window.location.hash = '#home';
                return;
            }

            const result = await res.json();

            if (!res.ok) {
                // Tratar erros específicos do processo de mudança de senha
                if (result.error) {
                    alert(result.error);
                } else {
                    alert('Erro ao alterar senha. Verifique sua senha atual.');
                }
                return;
            }

            // Reiniciar a sessão com a nova senha
            startAdminSession(newPassword);
            alert('Senha alterada com sucesso!');
            passwordForm.reset();
        };
    }

    // Adicionando ao final do bloco de eventos da área administrativa
    const prizeConfigForm = document.getElementById('prize-config-form');
    const imageUpload = document.getElementById('prize-image-upload');
    const uploadPreview = document.getElementById('upload-preview');

    if (imageUpload) {
        imageUpload.onchange = function (e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function (event) {
                    uploadPreview.innerHTML = `
                        <div class="mt-2">
                            <p class="text-sm text-gray-400 mb-1">Pré-visualização:</p>
                            <img src="${event.target.result}" alt="Preview" class="max-h-40 rounded-lg border border-gray-700">
                        </div>
                    `;
                };
                reader.readAsDataURL(file);
            }
        };
    }

    if (prizeConfigForm) {
        prizeConfigForm.onsubmit = async (e) => {
            e.preventDefault();

            const prizeName = document.getElementById('prize-name').value;
            const prizePrice = parseFloat(document.getElementById('prize-price').value);
            const prizePixKey = document.getElementById('prize-pix-key').value;

            // Verificar se há uma imagem para upload
            let imageUrl = state.config.prizeImage || 'https://images.unsplash.com/photo-1601414241100-f9c4d1fc068d?q=80&w=400&h=400&auto=format&fit=crop';
            const fileInput = document.getElementById('prize-image-upload');

            // Verificar se há um arquivo selecionado
            if (fileInput.files.length > 0) {
                // Verificar se a sessão ainda é válida antes de fazer o upload
                if (!isAdminSessionValid()) {
                    endAdminSession();
                    alert("Sua sessão expirou. Faça login novamente.");
                    window.location.hash = '#home';
                    return;
                }

                const formData = new FormData();
                formData.append('image', fileInput.files[0]);
                formData.append('password', adminAuthPassword);
                formData.append('subAction', 'upload_prize_image');

                try {
                    const response = await fetch('api.php?action=admin_action', {
                        method: 'POST',
                        body: formData
                    });

                    if (response.ok) {
                        const result = await response.json();
                        if (result.imageUrl) {
                            imageUrl = result.imageUrl; // Atualiza a URL da imagem
                        }
                    } else if (response.status === 401) {
                        endAdminSession();
                        alert("Sua sessão expirou ou a senha está incorreta.");
                        window.location.hash = '#home';
                        return;
                    }
                } catch (error) {
                    console.error('Erro no upload:', error);
                    alert('Erro ao fazer upload da imagem.');
                    return;
                }
            }

            // Chamar a API para salvar as configurações
            const result = await callAdminApi('update_prize_config', {
                prizeName: prizeName,
                pricePerNumber: prizePrice,
                prizeImage: imageUrl,
                pixKey: prizePixKey
            });

            if (result) {
                alert('Configurações salvas com sucesso!');
                state.config = result.config;
                state.reservations = result.reservations;
                renderAdmin();
                if (window.lucide) window.lucide.createIcons();
            } else {
                alert('Erro ao salvar configurações.');
            }
        };
    }
}

// --- AÇÕES ADMIN (Via PHP) ---
window.adminAction = async (subAction, id = null) => {
    if (subAction === 'reset' && !confirm('ATENÇÃO: Isso apagará TODOS os dados. Deseja continuar?')) return;
    if (subAction === 'delete' && !confirm('Excluir esta reserva?')) return;

    const result = await callAdminApi(subAction, { id });
    if (result) {
        if (subAction === 'reset') location.reload();
        else {
            state.config = result.config;
            state.reservations = result.reservations;
            renderAdmin();
            if (window.lucide) window.lucide.createIcons();
        }
    }
};

// --- UTILITÁRIOS DE IMAGEM E COMPARTILHAMENTO ---
function dataURLtoFile(dataurl, filename) {
    let arr = dataurl.split(','), mime = arr[0].match(/:(.*?);/)[1],
        bstr = atob(arr[1]), n = bstr.length, u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
}

async function combineImages(prizeImageUrl, gridCanvas) {
    const padding = 20;
    const headerHeight = 100; // Espaço para título

    // Carregar imagem do prêmio
    const prizeImg = new Image();
    prizeImg.crossOrigin = "anonymous";
    await new Promise((resolve, reject) => {
        prizeImg.onload = resolve;
        prizeImg.onerror = () => {
            console.warn("Falha ao carregar imagem do prêmio, usando placeholder");
            // Se falhar, cria um placeholder
            prizeImg.width = 400;
            prizeImg.height = 300;
            resolve();
        };
        prizeImg.src = prizeImageUrl;
    });

    // Dimensões finais (baseado na largura do grid, que costuma ser o padrão de largura)
    const finalWidth = Math.max(gridCanvas.width, prizeImg.width < 500 ? 800 : prizeImg.width);

    // Escalar imagens para caber na largura se necessário
    const contentWidth = finalWidth - (padding * 2);

    // Altura proporcional do prêmio
    const scaleFactorPrize = contentWidth / prizeImg.width;
    const prizeHeight = prizeImg.height * scaleFactorPrize;

    // O grid já vem em tamanho adequado do html2canvas, mas vamos garantir
    const scaleFactorGrid = contentWidth / gridCanvas.width;
    const gridHeight = gridCanvas.height * scaleFactorGrid;

    const finalHeight = headerHeight + prizeHeight + padding + gridHeight + padding;

    const canvas = document.createElement('canvas');
    canvas.width = finalWidth;
    canvas.height = finalHeight;
    const ctx = canvas.getContext('2d');

    // Fundo
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Título
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.config.prizeName, finalWidth / 2, 60);

    // Grid (sempre seguro pois vem do html2canvas local) do prêmio
    // Tentativa segura de desenhar
    try {
        if (prizeImg.src) {
            ctx.drawImage(prizeImg, padding, headerHeight, contentWidth, prizeHeight);
        }
        ctx.drawImage(gridCanvas, padding, headerHeight + prizeHeight + padding, contentWidth, gridHeight);

        // Testar se o canvas está "sujo" (CORS)
        return canvas.toDataURL('image/png');
    } catch (e) {
        console.warn("Canvas tainted por imagem externa (CORS). Gerando sem a imagem do prêmio.", e);

        // Limpar e refazer sem a imagem do prêmio
        ctx.fillStyle = '#111827';
        ctx.fillRect(0, 0, canvas.width, canvas.height); // Limpa tudo

        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText(state.config.prizeName, finalWidth / 2, 60);

        // Desenhar Apenas Grid e um aviso
        ctx.fillStyle = '#f97316';
        ctx.font = 'italic 20px "Inter", sans-serif';
        ctx.fillText("(Imagem do prêmio protegida)", finalWidth / 2, headerHeight + 50);

        ctx.drawImage(gridCanvas, padding, headerHeight + prizeHeight + padding, contentWidth, gridHeight);

        return canvas.toDataURL('image/png');
    }
}

async function shareNative(title, text, url, imageBlob = null) {
    // Preparar dados para compartilhamento
    const shareData = {
        title: title,
        text: text,
        url: url // Restaurando URL sempre, pois alguns dispositivos/apps precisam disso
    };

    if (imageBlob && navigator.canShare && navigator.canShare({ files: [imageBlob] })) {
        shareData.files = [imageBlob];
    }

    try {
        if (navigator.share) {
            await navigator.share(shareData);
        } else {
            throw new Error("Web Share API não suportada");
        }
    } catch (err) {
        console.log("Erro no compartilhamento nativo ou cancelado:", err);

        // Fallback elegante com botões de ação
        const modal = window.open('', '_blank', 'width=600,height=800');

        // Criar URL para a imagem se existir
        const imgUrl = imageBlob ? URL.createObjectURL(imageBlob) : null;

        // Montar texto para WhatsApp (Fallback)
        // Se a url não estiver no texto, adicionamos.
        let fullText = text;
        if (url && !text.includes(url)) {
            fullText += ' ' + url;
        }

        const waLink = `https://wa.me/?text=${encodeURIComponent(fullText)}`;

        modal.document.write(`
            <!DOCTYPE html>
            <html lang="pt-br">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
                <title>Compartilhar Rifa</title>
                <style>
                    * { box-sizing: border-box; margin: 0; padding: 0; }
                    html, body {
                        width: 100%;
                        height: 100%;
                        background-color: #111827;
                    }
                    body { 
                        color: #fff; 
                        font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
                        padding: 20px; 
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: flex-start; /* Garante que comece do topo */
                    }
                    h3 { color: #f97316; margin-bottom: 10px; font-size: 1.5rem; }
                    p { color: #9ca3af; font-size: 1rem; margin-bottom: 20px; text-align: center; }
                    textarea { 
                        width: 100%; 
                        max-width: 100%;
                        height: 120px; 
                        background: #1f2937; 
                        color: #fff; 
                        border: 1px solid #374151; 
                        padding: 12px; 
                        border-radius: 8px; 
                        margin-bottom: 20px;
                        font-family: monospace;
                        font-size: 0.9rem;
                        resize: none;
                    }
                    img { 
                        max-width: 100%; 
                        height: auto;
                        max-height: 40vh;
                        border-radius: 12px; 
                        border: 2px solid #374151;
                        margin-bottom: 20px; 
                        object-fit: contain;
                    }
                    .btn-group {
                        display: flex;
                        flex-direction: column;
                        gap: 12px;
                        width: 100%;
                    }
                    .btn {
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        width: 100%;
                        padding: 16px;
                        border-radius: 12px;
                        font-weight: bold;
                        text-decoration: none;
                        border: none;
                        cursor: pointer;
                        font-size: 1.1rem; /* Botões maiores para toque */
                        transition: opacity 0.2s;
                        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
                    }
                    .btn:active { transform: scale(0.98); }
                    .btn-primary { background: #3b82f6; color: white; }
                    .btn-wa { background: #25d366; color: white; }
                    .btn-close { background: #f97316; color: white; }
                </style>
            </head>
            <body>
                <h3>Compartilhar Rifa</h3>
                <p>Toque na imagem para salvar ou use os botões:</p>
                
                ${imgUrl ? `<img src="${imgUrl}" id="preview-img">` : ''}
                
                <textarea readonly onclick="this.select()">${fullText}</textarea>
                
                <div class="btn-group">
                    <button onclick="tryShareNative()" class="btn btn-primary">
                        Estilo Nativo (Testar)
                    </button>
                    
                    <a href="${waLink}" target="_blank" class="btn btn-wa">
                        Enviar Texto no WhatsApp
                    </a>
                    
                    <button onclick="window.close()" class="btn btn-close">
                        Fechar Janela
                    </button>
                </div>

                <script>
                    async function tryShareNative() {
                        try {
                            const img = document.getElementById('preview-img');
                            let filesArray = [];
                            
                            if (img) {
                                const blob = await fetch(img.src).then(r => r.blob());
                                const file = new File([blob], 'rifa-share.png', { type: 'image/png' });
                                filesArray = [file];
                            }
                            
                            const shareData = {
                                title: '${title}',
                                text: \`${text}\` // Mantém quebras de linha
                                // Não passamos URL aqui se tiver arquivo, para priorizar a legenda
                            };

                            if (filesArray.length > 0 && navigator.canShare && navigator.canShare({ files: filesArray })) {
                                shareData.files = filesArray;
                            }

                            await navigator.share(shareData);
                        } catch (err) {
                            alert('Não foi possível abrir o compartilhamento nativo.\\nMotivo: ' + err.message);
                        }
                    }
                </script>
            </body>
            </html>
        `);
    }
}

window.shareWhatsApp = async (id) => {
    const res = state.reservations.find(r => r.id === id);
    const element = document.getElementById('print-area');

    // Captura apenas o grid para confirmação (Status da Rifa)
    const canvas = await html2canvas(element, { backgroundColor: '#111827' });
    const imgDataIdx = canvas.toDataURL('image/png');
    const file = dataURLtoFile(imgDataIdx, 'status-rifa.png');

    const link = window.location.href.split('#')[0];

    // Formatação exata solicitada: Saudação, Texto de confirmação, Números e Link
    const msg = `Olá *${res.name}*!\nConfirmamos seu pagamento da rifa *${state.config.prizeName}*.\n🔢 Números: ${res.numbers.join(', ')}\n📍 Link: ${link}`;

    await shareNative(
        'Confirmação de Rifa',
        msg,
        link,
        file
    );
};

window.generateInvitation = async () => {
    const gridElement = document.getElementById('print-area');

    // 1. Capturar o grid atual
    const gridCanvas = await html2canvas(gridElement, { backgroundColor: '#111827' });

    // 2. Combinar com a foto do prêmio
    const combinedDataUrl = await combineImages(state.config.prizeImage, gridCanvas);
    const file = dataURLtoFile(combinedDataUrl, 'convite-rifa.png');

    const link = window.location.href.split('#')[0];
    const msg = `Participe da rifa *${state.config.prizeName}*! \nConfira os números disponíveis e garanta o seu!\n📍 Link: ${link}`;

    await shareNative(
        'Convite da Rifa',
        msg,
        link,
        file
    );
};

window.finishRafflePrompt = async () => {
    const n = prompt('Número ganhador:');
    if (!n) return;
    const result = await callAdminApi('finish', { winningNumber: n });
    if (result) {
        state.config = result.config;
        window.location.hash = '#resultado';
    }
};

// --- TELA RESULTADO ---
function renderResult() {
    const app = document.getElementById('app');
    const winner = state.reservations.find(r => r.numbers.includes(state.config.winningNumber));
    app.innerHTML = `
        <div class="max-w-2xl mx-auto px-4 py-16 text-center animate-fade-in">
            <i data-lucide="trophy" class="w-20 h-20 text-orange-500 mx-auto mb-6"></i>
            <h1 class="text-4xl font-black mb-8">SORTEIO REALIZADO!</h1>
            <div class="bg-gray-800 p-10 rounded-3xl border-4 border-orange-500 shadow-2xl mb-8 relative">
                <p class="text-gray-400 uppercase tracking-widest text-sm mb-2">Número Premiado</p>
                <div class="text-9xl font-black text-white">${state.config.winningNumber}</div>
            </div>
            <div class="bg-white text-black p-6 rounded-2xl shadow-xl">
                <p class="text-sm font-bold text-gray-500 uppercase">Ganhador(a)</p>
                <p class="text-3xl font-black text-orange-600">${winner ? winner.name : 'Número não vendido'}</p>
                <p class="text-gray-500 mt-2">Data: ${state.config.drawDate}</p>
            </div>
            <button onclick="window.location.hash='#home'; location.reload();" class="mt-10 text-gray-500 hover:text-white transition-all">Voltar ao início</button>
        </div>
    `;
}

window.logoutAdmin = function () {
    endAdminSession();
    alert("Você foi desconectado com sucesso!");
    window.location.hash = '#home';
    location.reload();
};

// Função para verificar a senha do administrador
async function verifyAdminPassword(password) {
    try {
        const res = await fetch('api.php?action=admin_action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                password: password,
                subAction: 'verify' // Uma ação fictícia apenas para verificar a senha
            })
        });

        // Se receber 401, a senha está incorreta
        if (res.status === 401) {
            return false;
        }

        // Se a resposta for OK, a senha está correta
        return res.ok;
    } catch (error) {
        console.error("Erro ao verificar senha:", error);
        return false;
    }
}
