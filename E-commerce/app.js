// O array db começa vazio e será preenchido pelo fetch do servidor
let db = [];

const service = {
    carrinho: [],
    
    // 1. Adicionar ao Carrinho
    adicionar(id) {
        const item = db.find(p => p.id === id);
        if (!item) return;

        // Verifica se ainda tem estoque baseado no que já está no carrinho
        const jaNoCarrinho = this.carrinho.filter(i => i.id === id).length;
        if (jaNoCarrinho + 1 > item.estoque) {
            alert(`❌ Limite atingido! Apenas ${item.estoque} unidades de ${item.nome} disponíveis.`);
            return;
        }

        this.carrinho.push({...item});
        this.atualizarInterfaceCarrinho();
    },

    // 2. Remover do Carrinho
    remover(index) {
        this.carrinho.splice(index, 1);
        this.atualizarInterfaceCarrinho();
    },

    // 3. Finalizar Compra (Comunicação com o Backend)
    async finalizar() {
        if (this.carrinho.length === 0) return alert("Seu carrinho está vazio!");

        try {
            const response = await fetch('http://localhost:3000/order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(this.carrinho)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Erro ao processar pedido");
            }

            // SUCESSO: Atualiza o estoque local com os dados vindos do servidor
            result.estoqueAtualizado?.forEach(atual => {
                const produto = db.find(p => p.id === atual.id);
                if (produto) produto.estoque = atual.novoEstoque;
            });

            alert("✅ Compra confirmada! Estoque atualizado.");
            
            // Limpa o estado local
            this.carrinho = [];
            this.atualizarInterfaceCarrinho();
            render(db); // Redesenha os produtos na tela com o novo estoque
            
            if (typeof toggleCart === "function") toggleCart(); // Fecha o menu lateral

        } catch (err) {
            alert("Erro: " + err.message);
            console.error(err);
        }
    },

    // 4. Atualizar o HTML do Carrinho
    atualizarInterfaceCarrinho() {
        const list = document.getElementById('cart-items-list');
        const count = document.getElementById('cart-count');
        const totalElem = document.getElementById('cart-total');

        if (count) count.innerText = this.carrinho.length;
        
        if (list) {
            list.innerHTML = this.carrinho.map((item, idx) => `
                <div class="cart-item-ui" style="display:flex; gap:12px; margin-bottom:15px; align-items:center; background:#111; padding:10px; border-radius:10px;">
                    <img src="${item.img}" style="width:50px; height:50px; border-radius:6px; object-fit:cover">
                    <div style="flex:1">
                        <h4 style="margin:0; font-size:0.85rem; color:#fff">${item.nome}</h4>
                        <b style="color:#00ffaa">R$ ${item.preco}</b>
                    </div>
                    <button onclick="service.remover(${idx})" style="background:none; color:#ff4444; border:none; cursor:pointer; font-size:1.2rem">×</button>
                </div>
            `).join('');
        }

        const total = this.carrinho.reduce((acc, i) => acc + i.preco, 0);
        if (totalElem) totalElem.innerText = `R$ ${total.toFixed(2)}`;
    }
};

// ==================== FUNÇÕES DE RENDERIZAÇÃO ====================

// Busca os produtos do servidor (db.json)
async function fetchProdutos() {
    try {
        const res = await fetch('http://localhost:3000/products');
        db = await res.json();
        render(db);
    } catch (err) {
        console.error("Erro ao conectar com o servidor. Verifique se o node server.js está rodando.");
    }
}

// Desenha os cards de produto no HTML
function render(produtos) {
    const grid = document.getElementById('product-list');
    if (!grid) return;

    grid.innerHTML = produtos.map(p => `
        <article class="card" style="opacity: ${p.estoque < 1 ? '0.6' : '1'}">
            <div style="position:relative">
                <img src="${p.img}" class="product-img" style="width:100%; border-radius:12px">
                ${p.estoque < 1 ? '<span style="position:absolute; top:10px; left:10px; background:red; padding:5px; border-radius:5px; font-size:0.7rem">ESGOTADO</span>' : ''}
            </div>
            <div class="info">
                <span class="category" style="color:#888; font-size:0.7rem; text-transform:uppercase">${p.cat}</span>
                <h3 style="margin:5px 0">${p.nome}</h3>
                <span class="price" style="font-size:1.2rem; font-weight:bold; color:#00ffaa">R$ ${p.preco}</span>
                <p style="font-size:0.75rem; margin:8px 0; color:${p.estoque > 3 ? '#666' : '#ffaa00'}">
                    Estoque: ${p.estoque} unidades
                </p>
                <button class="add-btn" 
                    onclick="service.adicionar(${p.id})" 
                    ${p.estoque < 1 ? 'disabled style="background:#333; cursor:not-allowed"' : ''}>
                    ${p.estoque < 1 ? 'FORA DE ESTOQUE' : 'ADICIONAR AO SETUP'}
                </button>
            </div>
        </article>
    `).join('');
}

// Filtros de Categoria
function filtrar(cat) {
    document.querySelectorAll('.filter-tag').forEach(t => t.classList.remove('active'));
    if (event) event.target.classList.add('active');
    
    const filtrados = cat === 'Todos' ? db : db.filter(p => p.cat === cat);
    render(filtrados);
}

// Abrir/Fechar Carrinho
function toggleCart() {
    const sidebar = document.getElementById('cart-sidebar');
    if (sidebar) sidebar.classList.toggle('open');
}

// Inicialização Global
document.addEventListener('DOMContentLoaded', () => {
    // 1. Busca dados iniciais
    fetchProdutos();

    // 2. Configura Busca
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const termo = e.target.value.toLowerCase();
            const filtrados = db.filter(p => p.nome.toLowerCase().includes(termo));
            render(filtrados);
        });
    }

    // 3. Botão Finalizar
    const btnFinalizar = document.querySelector('.buy-finish');
    if (btnFinalizar) {
        btnFinalizar.addEventListener('click', () => service.finalizar());
    }
});