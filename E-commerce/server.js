const express = require('express');
const cors = require('cors');
const fs = require('fs');

const app = express();
const PORT = 3000;

// Middlewares
app.use(cors());
app.use(express.json());

// Caminhos dos arquivos
const filePath = './orders.json';
const dbPath = './db.json';

// ==================== INICIALIZAÇÃO DE DADOS ====================

// Criar arquivo de pedidos se não existir
if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify([], null, 2));
}

// Inicializa o banco de dados de produtos se não existir
if (!fs.existsSync(dbPath)) {
    const produtosIniciais = [
        { id: 1, nome: "RTX 4070 Super", preco: 4599, cat: "Hardware", img: "https://images.unsplash.com/photo-1591488320449-011701bb6704?w=400", estoque: 8 },
        { id: 2, nome: "Teclado Mecânico RGB", preco: 350, cat: "Periféricos", img: "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=400", estoque: 15 },
        { id: 3, nome: "Ryzen 7 7800X3D", preco: 2800, cat: "Hardware", img: "https://images.unsplash.com/photo-1591405351990-4726e331f141?w=400", estoque: 6 },
        { id: 4, nome: "Monitor 144Hz IPS", preco: 1200, cat: "Monitores", img: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=400", estoque: 12 },
        { id: 5, nome: "Mouse Gamer Pro 26K", preco: 420, cat: "Periféricos", img: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=400", estoque: 20 },
        { id: 6, nome: "Gabinete Aquário", preco: 550, cat: "Hardware", img: "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=400", estoque: 9 }
    ];
    fs.writeFileSync(dbPath, JSON.stringify(produtosIniciais, null, 2));
}

// Carregar estoque em memória para acesso rápido
let estoqueDB = JSON.parse(fs.readFileSync(dbPath));

// ==================== ROTAS API ====================

// Rota para listar produtos (Frontend usa isso ao carregar a página)
app.get('/products', (req, res) => {
    res.json(estoqueDB);
});

// Rota para processar a compra (POST /order)
app.post('/order', (req, res) => {
    try {
        const carrinho = req.body;

        if (!carrinho || carrinho.length === 0) {
            return res.status(400).json({ error: 'O carrinho enviado está vazio.' });
        }

        const itensComprados = [];
        const estoqueAtualizadoParaEnvio = [];

        // Validação e Processamento
        for (const item of carrinho) {
            const produto = estoqueDB.find(p => p.id === item.id);
            
            if (!produto) {
                return res.status(404).json({ error: `Produto ${item.nome} não encontrado no banco.` });
            }

            if (produto.estoque < 1) {
                return res.status(400).json({ error: `Estoque esgotado para o item: ${item.nome}` });
            }

            // Baixa no estoque em memória
            produto.estoque -= 1;

            // Adiciona aos itens que serão retornados no JSON de sucesso
            itensComprados.push({
                id: produto.id,
                nome: produto.nome,
                preco: produto.preco
            });

            // Adiciona para o frontend saber o novo valor de cada item
            estoqueAtualizadoParaEnvio.push({
                id: produto.id,
                novoEstoque: produto.estoque
            });
        }

        // 1. Persistir o Pedido no orders.json
        const pedidos = JSON.parse(fs.readFileSync(filePath));
        const novoPedido = {
            id: Date.now(),
            itens: itensComprados,
            total: itensComprados.reduce((acc, i) => acc + i.preco, 0),
            data: new Date().toISOString()
        };
        pedidos.push(novoPedido);
        fs.writeFileSync(filePath, JSON.stringify(pedidos, null, 2));

        // 2. Persistir o novo estoque no db.json
        fs.writeFileSync(dbPath, JSON.stringify(estoqueDB, null, 2));

        console.log(`✅ Compra #${novoPedido.id} finalizada com sucesso.`);

        // 3. Retornar resposta completa com os itens comprados
        res.json({
            success: true,
            message: "Compra realizada com sucesso!",
            detalhes: {
                pedidoId: novoPedido.id,
                total: novoPedido.total,
                itensComprados: itensComprados // Retorna o JSON dos itens
            },
            estoqueAtualizado: estoqueAtualizadoParaEnvio
        });

    } catch (err) {
        console.error("Erro interno:", err);
        res.status(500).json({ error: "Erro ao processar o pedido no servidor." });
    }
});

// Inicialização
app.listen(PORT, () => {
    console.log(`-------------------------------------------`);
    console.log(`🚀 DERYCK SERVER ONLINE EM: http://localhost:${PORT}`);
    console.log(`📦 Banco de dados: ${dbPath}`);
    console.log(`📝 Registro de ordens: ${filePath}`);
    console.log(`-------------------------------------------`);
});