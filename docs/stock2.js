"use strict";

const API_URL = "";

// ======================================================
// 1. AUTENTICAÇÃO E SESSÃO DO USUÁRIO LOGADO
// ======================================================
function getLoggedUser() {
  try {
    const raw = sessionStorage.getItem("usuarioLogado") || localStorage.getItem("usuarioLogado");
    if (!raw) return null;
    const user = JSON.parse(raw);
    if (!user || !user.id) {
      sessionStorage.removeItem("usuarioLogado");
      localStorage.removeItem("usuarioLogado");
      return null;
    }
    return user;
  } catch (error) {
    console.error("Erro ao ler sessão do usuário:", error);
    sessionStorage.removeItem("usuarioLogado");
    localStorage.removeItem("usuarioLogado");
    return null;
  }
}

const currentUser = getLoggedUser();
if (!currentUser) {
  window.location.href = "index.html";
}

function sairDaConta() {
  if (currentUser && currentUser.id) {
    localStorage.removeItem(`system-flow-stock-profile-${currentUser.id}`);
  }
  localStorage.removeItem("system-flow-stock-profile");
  localStorage.removeItem("usuarioLogado");
  sessionStorage.removeItem("usuarioLogado");
  window.location.href = "index.html";
}

// Preenche os dados da conta na Home e em Configurações
const nomeTitulo = document.getElementById("usuario-nome-titulo") || document.querySelector(".nome span");
if (nomeTitulo && currentUser) {
  nomeTitulo.textContent = currentUser.nome;
}

const configNome = document.getElementById("config-usuario-nome");
const configEmail = document.getElementById("config-usuario-email");
if (configNome && currentUser) configNome.textContent = currentUser.nome;
if (configEmail && currentUser) configEmail.textContent = currentUser.email;

// Mantém nome e limite de alerta separados para cada conta neste navegador.
const profileNameStorageKey = currentUser
  ? `system-flow-stock-display-name-${currentUser.id}`
  : "system-flow-stock-display-name";
const lowStockStorageKey = currentUser
  ? `system-flow-stock-low-limit-${currentUser.id}`
  : "system-flow-stock-low-limit";
const savedDisplayName = localStorage.getItem(profileNameStorageKey);
const displayedName = savedDisplayName || currentUser?.nome || "Nome";
const nomeInput = document.getElementById("config-nome-input");
const limiteInput = document.getElementById("config-limite-estoque");
const statusLimiteLabel = document.getElementById("status-limite-label");
const nomeFeedback = document.getElementById("config-nome-feedback");
const limiteFeedback = document.getElementById("config-limite-feedback");
const savedLowStockLimit = localStorage.getItem(lowStockStorageKey);
let lowStockLimit = savedLowStockLimit === null ? 5 : Number(savedLowStockLimit);
if (!Number.isInteger(lowStockLimit) || lowStockLimit < 0) lowStockLimit = 5;

if (nomeTitulo) nomeTitulo.textContent = displayedName;
if (configNome) configNome.textContent = displayedName;
if (nomeInput) nomeInput.value = displayedName;
if (limiteInput) limiteInput.value = String(lowStockLimit);
if (statusLimiteLabel) statusLimiteLabel.textContent = `Estoque baixo (até ${lowStockLimit})`;

// Salva o nome e atualiza imediatamente a saudação da Home.
document.getElementById("form-config-nome")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const nome = nomeInput.value.trim();
  if (!nome) {
    nomeFeedback.textContent = "Informe um nome válido.";
    nomeFeedback.style.color = "#ff4d4d";
    return;
  }
  localStorage.setItem(profileNameStorageKey, nome);
  if (nomeTitulo) nomeTitulo.textContent = nome;
  if (configNome) configNome.textContent = nome;
  nomeFeedback.textContent = "Nome salvo.";
  nomeFeedback.style.color = "#00ff88";
});

// Atualiza o limite de alerta e recalcula o indicador de estoque baixo.
document.getElementById("form-config-alerta")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const limite = Number(limiteInput.value);
  if (!Number.isInteger(limite) || limite < 0) {
    limiteFeedback.textContent = "Informe um número inteiro igual ou maior que zero.";
    limiteFeedback.style.color = "#ff4d4d";
    return;
  }
  lowStockLimit = limite;
  localStorage.setItem(lowStockStorageKey, String(lowStockLimit));
  if (statusLimiteLabel) statusLimiteLabel.textContent = `Estoque baixo (até ${lowStockLimit})`;
  updateStatusSummary();
  renderProducts();
  limiteFeedback.textContent = "Limite salvo.";
  limiteFeedback.style.color = "#00ff88";
});

const btnSairHome = document.getElementById("btn-sair-home");
const btnSairConfig = document.getElementById("btn-sair-config");
if (btnSairHome) btnSairHome.addEventListener("click", sairDaConta);
if (btnSairConfig) btnSairConfig.addEventListener("click", sairDaConta);

// ======================================================
// 2. FOTO DE AVATAR ISOLADA POR CONTA
// ======================================================
const inputFoto = document.getElementById("input-foto");
const imgAvatar = document.getElementById("img-avatar");
const avatarStorageKey = currentUser ? `avatarUsuario-${currentUser.id}` : "avatarUsuario";

const fotoSalva = localStorage.getItem(avatarStorageKey);
if (fotoSalva && imgAvatar) {
  imgAvatar.src = fotoSalva;
}

if (inputFoto) {
  inputFoto.addEventListener("change", function () {
    const arquivo = this.files[0];
    if (arquivo) {
      const leitor = new FileReader();
      leitor.onload = function (evento) {
        const imagemBase64 = evento.target.result;
        imgAvatar.src = imagemBase64;
        localStorage.setItem(avatarStorageKey, imagemBase64);
      };
      leitor.readAsDataURL(arquivo);
    }
  });
}

// ======================================================
// 3. NAVEGAÇÃO ENTRE ABAS (HOME, STATUS, GERENCIAR, CONFIGURAÇÕES)
// ======================================================
const navs = document.querySelectorAll(".btn-nav2");
const contents = document.querySelectorAll(".content2");

// Mantém cores suaves nos títulos principais das três abas.
if (typeof gsap !== "undefined") {
  gsap.timeline({
    repeat: -1,
    defaults: { duration: 2.7, ease: "sine.inOut" },
  })
    .to(".titulo-animado", { color: "#c084fc", stagger: 0.18 })
    .to(".titulo-animado", { color: "#60a5fa", stagger: 0.18 })
    .to(".titulo-animado", { color: "#34d399", stagger: 0.18 })
    .to(".titulo-animado", { color: "#ffffff", stagger: 0.18 });
}

navs.forEach((nav) => {
  nav.addEventListener("click", () => {
    const content = document.getElementById(nav.dataset.contentId);
    if (!content || !content.classList.contains("content2")) return;

    // Ativa o painel escolhido antes da animação para que o GSAP possa calculá-lo corretamente.
    contents.forEach((panel) => {
      panel.classList.toggle("active", panel === content);
    });

    navs.forEach((button) => {
      if (button === nav) {
        button.setAttribute("aria-current", "page");
      } else {
        button.removeAttribute("aria-current");
      }
    });

    // Anima suavemente o painel e seus cartões ao trocar de aba.
    if (typeof gsap !== "undefined") {
      gsap.killTweensOf(content);
      gsap.fromTo(
        content,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 1.2, ease: "power3.out", clearProps: "transform" }
      );
      const cards = content.querySelectorAll(
        ".card-perfil, .status-resumo, .status-movimentacoes, .status-card, .gerenciar-heading, .produto-form:not([hidden]), .produto-lista, .configuracao-card"
      );
      gsap.fromTo(
        cards,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 1.0, stagger: 0.14, ease: "power3.out", overwrite: "auto" }
      );
    }
  });
});

// ======================================================
// 4. GERENCIAMENTO DE PRODUTOS E MOVIMENTAÇÕES (SQLITE)
// ======================================================
const productForm = document.getElementById("form-produto");
if (productForm) productForm.noValidate = true;

const openProductFormButton = document.getElementById("abrir-form-produto");
const cancelProductFormButton = document.getElementById("cancelar-form-produto");
const productPhotoInput = document.getElementById("produto-foto");
const productPhotoPreview = document.getElementById("produto-foto-preview");
const productFeedback = document.getElementById("produto-feedback");
const tableFeedback = document.getElementById("tabela-feedback");
const productList = document.getElementById("lista-produtos");
const productEmptyState = document.getElementById("produto-lista-vazia");
const productCount = document.getElementById("produto-contagem");
const lowStockAlerts = [
  document.getElementById("alerta-estoque-status"),
  document.getElementById("alerta-estoque-gerenciar"),
];
const stockNotification = document.getElementById("estoque-notificacao");

let products = [];
let movements = [];

// Mantém os dois avisos sincronizados com o limite escolhido pelo usuário.
function updateLowStockAlerts() {
  const criticalProducts = products.filter(
    (product) => Number(product.quantidade) <= lowStockLimit
  );

  lowStockAlerts.forEach((alert) => {
    if (!alert) return;
    const list = alert.querySelector("ul");
    list.replaceChildren();
    alert.hidden = criticalProducts.length === 0;

    criticalProducts.forEach((product) => {
      const item = document.createElement("li");
      item.textContent = `${product.nome} (${Number(product.quantidade)} un. restantes)`;
      list.appendChild(item);
    });
  });
}

// Exibe um aviso temporário e acessível para uma operação que atingiu o limite.
function showStockNotification(product) {
  if (!stockNotification) return;
  stockNotification.textContent =
    `Atenção: o produto ${product.nome} atingiu o estoque mínimo ` +
    `(${Number(product.quantidade)} un.). Atente-se à reposição!`;
  stockNotification.hidden = false;
  window.clearTimeout(showStockNotification.timeoutId);
  showStockNotification.timeoutId = window.setTimeout(() => {
    stockNotification.hidden = true;
  }, 8000);
}

// Recalcula os indicadores com os produtos atuais e o limite escolhido.
function updateStatusSummary() {
  const totalProdutos = document.getElementById("status-total-produtos");
  const totalUnidades = document.getElementById("status-total-unidades");
  const valorTotal = document.getElementById("status-valor-total");
  const estoqueBaixo = document.getElementById("status-estoque-baixo");
  if (statusLimiteLabel) {
    statusLimiteLabel.textContent = `Estoque baixo (até ${lowStockLimit})`;
  }

  if (totalProdutos) totalProdutos.textContent = String(products.length);
  if (totalUnidades) {
    totalUnidades.textContent = String(
      products.reduce((total, product) => total + Number(product.quantidade || 0), 0)
    );
  }
  if (valorTotal) {
    valorTotal.textContent = formatProductPrice(
      products.reduce(
        (total, product) => total + Number(product.quantidade || 0) * Number(product.valor || 0),
        0
      )
    );
  }
  if (estoqueBaixo) {
    estoqueBaixo.textContent = String(
      products.filter((product) => Number(product.quantidade) <= lowStockLimit).length
    );
  }
  updateLowStockAlerts();
}

// Escapa caracteres especiais para evitar quebra de layout no relatório impresso.
function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Gera um relatório visual completo (estoque + compras e vendas) para impressão / salvar em PDF.
document.getElementById("btn-imprimir-relatorio")?.addEventListener("click", async () => {
  const feedback = document.getElementById("config-dados-feedback");

  if (!products.length && !movements.length) {
    if (feedback) {
      feedback.textContent = "Não há produtos nem movimentações registradas para gerar o relatório.";
      feedback.style.color = "#ff4d4d";
    }
    return;
  }

  const janelaRelatorio = window.open("", "_blank", "width=980,height=740");
  if (!janelaRelatorio) {
    if (feedback) {
      feedback.textContent = "Permita pop-ups no navegador para abrir o relatório de impressão.";
      feedback.style.color = "#ff4d4d";
    }
    return;
  }

  // Garante o histórico atualizado direto do banco antes de montar o PDF.
  let historicoMovimentacoes = [...movements];
  try {
    const resp = await fetch(`${API_URL}/api/movimentacoes?usuario_id=${encodeURIComponent(currentUser.id)}`);
    if (resp.ok) {
      historicoMovimentacoes = await resp.json();
      movements = historicoMovimentacoes;
    }
  } catch (error) {
    console.error("Erro ao atualizar movimentações para o relatório:", error);
  }

  const dataEmissao = new Date().toLocaleString("pt-BR");
  const totalProdutos = products.length;
  const totalUnidades = products.reduce((soma, p) => soma + Number(p.quantidade || 0), 0);
  const valorTotalGeral = products.reduce(
    (soma, p) => soma + Number(p.quantidade || 0) * Number(p.valor || 0),
    0
  );
  const itensCriticos = products.filter((p) => Number(p.quantidade) <= lowStockLimit).length;

  const linhasProdutos = products.length
    ? products
        .map((produto) => {
          const qtd = Number(produto.quantidade || 0);
          const unitario = Number(produto.valor || 0);
          const subtotal = qtd * unitario;
          const baixo = qtd <= lowStockLimit;

          return `
            <tr>
              <td>
                <strong>${escapeHtml(produto.nome)}</strong>
                ${baixo ? '<span class="tag-baixo">Estoque baixo</span>' : ""}
              </td>
              <td>${escapeHtml(produto.categoria)}</td>
              <td>${escapeHtml(produto.marca)}</td>
              <td class="num ${baixo ? "critico" : ""}">${qtd}</td>
              <td class="num">${formatProductPrice(unitario)}</td>
              <td class="num"><strong>${formatProductPrice(subtotal)}</strong></td>
            </tr>
          `;
        })
        .join("")
    : `<tr><td colspan="6" class="vazio">Nenhum produto cadastrado no estoque atual.</td></tr>`;

  // Filtra e organiza todas as movimentações (compras/entradas, vendas/saídas e cadastros/exclusões).
  const comprasVendas = historicoMovimentacoes.filter((mov) =>
    /compra|venda|entrada|sa[ií]da/i.test(String(mov.acao || ""))
  );
  const totalCompras = historicoMovimentacoes.filter((mov) =>
    /compra|entrada/i.test(String(mov.acao || ""))
  ).length;
  const totalVendas = historicoMovimentacoes.filter((mov) =>
    /venda|sa[ií]da/i.test(String(mov.acao || ""))
  ).length;

  const listaParaExibir = historicoMovimentacoes.length ? historicoMovimentacoes : comprasVendas;
  const linhasMovimentacoes = listaParaExibir.length
    ? listaParaExibir
        .map((mov) => {
          const acao = String(mov.acao || "");
          let classeBadge = "badge-outro";
          if (/venda|sa[ií]da/i.test(acao)) classeBadge = "badge-venda";
          else if (/compra|entrada/i.test(acao)) classeBadge = "badge-compra";

          return `
            <tr>
              <td><span class="badge ${classeBadge}">${escapeHtml(acao)}</span></td>
              <td><strong>${escapeHtml(mov.produto)}</strong></td>
              <td class="num">${escapeHtml(mov.data_hora)}</td>
            </tr>
          `;
        })
        .join("")
    : `<tr><td colspan="3" class="vazio">Nenhuma compra ou venda registrada até o momento.</td></tr>`;

  janelaRelatorio.document.write(`
    <!doctype html>
    <html lang="pt-BR">
      <head>
        <meta charset="UTF-8" />
        <title>Relatório de Estoque e Movimentações - System Flow</title>
        <style>
          * { box-sizing: border-box; font-family: "Segoe UI", Arial, sans-serif; }
          body { margin: 28px; color: #111827; background: #ffffff; }
          header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #7c3aed; padding-bottom: 14px; margin-bottom: 20px; }
          header h1 { margin: 0; font-size: 22px; color: #1e1b2e; }
          header p { margin: 4px 0 0; font-size: 13px; color: #4b5563; }
          .meta { text-align: right; font-size: 12px; color: #4b5563; }
          .resumo { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 24px; }
          .card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 11px 12px; background: #f9fafb; }
          .card small { display: block; font-size: 10.5px; text-transform: uppercase; color: #6b7280; margin-bottom: 4px; }
          .card strong { font-size: 17px; color: #111827; }
          h2 { font-size: 15px; color: #1e1b2e; margin: 24px 0 10px; border-left: 4px solid #7c3aed; padding-left: 8px; }
          table { width: 100%; border-collapse: collapse; font-size: 12.5px; margin-bottom: 12px; }
          th { background: #1e1b2e; color: #ffffff; text-align: left; padding: 9px 8px; font-weight: 600; }
          th.num, td.num { text-align: right; }
          td { border-bottom: 1px solid #e5e7eb; padding: 8px; }
          tr:nth-child(even) td { background: #f9fafb; }
          .vazio { text-align: center; color: #6b7280; padding: 14px; }
          .critico { color: #dc2626; font-weight: 700; }
          .tag-baixo { display: inline-block; margin-left: 6px; padding: 2px 6px; font-size: 10px; font-weight: 600; color: #b91c1c; background: #fee2e2; border-radius: 4px; }
          .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
          .badge-compra { background: #dbeafe; color: #1d4ed8; }
          .badge-venda { background: #dcfce7; color: #15803d; }
          .badge-outro { background: #f3e8ff; color: #6d28d9; }
          footer { margin-top: 26px; font-size: 11px; color: #6b7280; text-align: center; border-top: 1px solid #e5e7eb; padding-top: 10px; }
          @media print {
            body { margin: 12mm; }
            .card, th, .badge, .tag-baixo { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            h2 { page-break-after: avoid; }
            tr { page-break-inside: avoid; }
          }
        </style>
      </head>
      <body>
        <header>
          <div>
            <h1>System Flow — Relatório Geral de Estoque</h1>
            <p>Cliente / Conta: ${escapeHtml(displayedName)}</p>
          </div>
          <div class="meta">
            <div>Emitido em: ${escapeHtml(dataEmissao)}</div>
            <div>Limite de alerta: até ${lowStockLimit} un.</div>
          </div>
        </header>

        <section class="resumo">
          <div class="card"><small>Produtos Cadastrados</small><strong>${totalProdutos}</strong></div>
          <div class="card"><small>Unidades em Estoque</small><strong>${totalUnidades}</strong></div>
          <div class="card"><small>Valor Total em Estoque</small><strong>${formatProductPrice(valorTotalGeral)}</strong></div>
          <div class="card"><small>Itens em Estoque Baixo</small><strong>${itensCriticos}</strong></div>
          <div class="card"><small>Compras / Entradas</small><strong>${totalCompras}</strong></div>
          <div class="card"><small>Vendas / Saídas</small><strong>${totalVendas}</strong></div>
        </section>

        <h2>1. Posição Atual do Estoque</h2>
        <table>
          <thead>
            <tr>
              <th>Produto</th>
              <th>Categoria</th>
              <th>Marca</th>
              <th class="num">Qtd.</th>
              <th class="num">Valor Unitário</th>
              <th class="num">Valor Total</th>
            </tr>
          </thead>
          <tbody>
            ${linhasProdutos}
          </tbody>
        </table>

        <h2>2. Histórico de Compras, Vendas e Movimentações</h2>
        <table>
          <thead>
            <tr>
              <th>Operação</th>
              <th>Produto</th>
              <th class="num">Data e Hora</th>
            </tr>
          </thead>
          <tbody>
            ${linhasMovimentacoes}
          </tbody>
        </table>

        <footer>Relatório gerado automaticamente pelo System Flow.</footer>
      </body>
    </html>
  `);

  janelaRelatorio.document.close();
  janelaRelatorio.focus();
  window.setTimeout(() => {
    janelaRelatorio.print();
  }, 250);

  if (feedback) {
    feedback.textContent = "Relatório completo aberto para impressão / salvar em PDF.";
    feedback.style.color = "#00ff88";
  }
});

// Confirma e remove os produtos de teste usando a rota existente de exclusão.
document.getElementById("btn-resetar-dados")?.addEventListener("click", async (event) => {
  const feedback = document.getElementById("config-dados-feedback");
  if (!products.length) {
    feedback.textContent = "Não há produtos para remover.";
    feedback.style.color = "#ff4d4d";
    return;
  }
  const confirmar = window.confirm(
    `Remover os ${products.length} produtos desta conta? Esta ação não pode ser desfeita.`
  );
  if (!confirmar) {
    return;
  }

  const button = event.currentTarget;
  button.disabled = true;
  feedback.textContent = "Removendo produtos...";
  feedback.style.color = "";
  try {
    for (const product of [...products]) {
      const resposta = await fetch(
        `${API_URL}/api/produtos/${product.id}?usuario_id=${encodeURIComponent(currentUser.id)}`,
        { method: "DELETE" }
      );
      if (!resposta.ok) throw new Error("Não foi possível remover todos os produtos.");
    }
    await loadProductsFromServer();
    await loadMovementsFromServer();
    feedback.textContent = "Produtos de teste removidos.";
    feedback.style.color = "#00ff88";
  } catch (error) {
    console.error("Erro ao resetar os dados de teste:", error);
    feedback.textContent = "Erro ao remover os produtos. Atualize e tente novamente.";
    feedback.style.color = "#ff4d4d";
    await loadProductsFromServer();
    await loadMovementsFromServer();
  } finally {
    button.disabled = false;
  }
});

function formatProductPrice(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function mostrarFeedbackTabela(mensagem, isErro = false) {
  if (!tableFeedback) return;
  tableFeedback.textContent = mensagem;
  tableFeedback.style.color = isErro ? "#ff4d4d" : "#00ff88";
  tableFeedback.style.fontWeight = isErro ? "600" : "400";
}

function mostrarFeedbackProduto(mensagem, tipo = "erro") {
  if (!productFeedback) return;
  productFeedback.textContent = mensagem;
  if (!mensagem) {
    productFeedback.style.color = "";
    productFeedback.style.fontWeight = "";
    return;
  }
  productFeedback.style.color = tipo === "erro" ? "#ff4d4d" : "#c084fc";
  productFeedback.style.fontWeight = tipo === "erro" ? "600" : "400";
}

// Busca os produtos do usuário logado no banco SQLite
async function loadProductsFromServer() {
  if (!currentUser) return;

  try {
    const resposta = await fetch(`${API_URL}/api/produtos?usuario_id=${encodeURIComponent(currentUser.id)}`);
    if (!resposta.ok) throw new Error("Erro ao carregar produtos do servidor.");

    const { produtos } = await resposta.json();
    products = produtos || [];
    updateStatusSummary();

    renderProducts();
  } catch (error) {
    console.error("Não foi possível carregar os produtos:", error);
    mostrarFeedbackTabela("Erro ao carregar produtos do servidor.", true);
  }
}

// Busca o histórico de movimentações do usuário logado
async function loadMovementsFromServer() {
  if (!currentUser) return;

  try {
    const resposta = await fetch(`${API_URL}/api/movimentacoes?usuario_id=${encodeURIComponent(currentUser.id)}`);
    if (!resposta.ok) throw new Error("Erro ao carregar movimentações.");

    const movimentacoes = await resposta.json();
    movements = movimentacoes || [];
    const movementList = document.getElementById("lista-movimentacoes");
    const movementEmpty = document.getElementById("movimentacoes-lista-vazia");

    if (!movementList) return;
    movementList.replaceChildren();
    if (movementEmpty) movementEmpty.hidden = movements.length > 0;

    movements.forEach((mov) => {
      const row = document.createElement("tr");
      row.className = "produto-linha";

      // Cria uma etiqueta colorida: verde para venda, azul para compra e roxo para cadastro.
      const actionCell = document.createElement("td");
      const actionBadge = document.createElement("span");
      const actionText = String(mov.acao || "");
      actionBadge.className = "movimentacao-acao";
      actionBadge.textContent = actionText;

      if (/venda/i.test(actionText)) {
        actionBadge.classList.add("movimentacao-venda");
      } else if (/compra/i.test(actionText)) {
        actionBadge.classList.add("movimentacao-compra");
      } else {
        actionBadge.classList.add("movimentacao-purple");
      }
      actionCell.appendChild(actionBadge);

      const productCell = document.createElement("td");
      productCell.textContent = mov.produto;

      const dateCell = document.createElement("td");
      dateCell.textContent = mov.data_hora;

      row.append(actionCell, productCell, dateCell);
      movementList.appendChild(row);
    });
  } catch (error) {
    console.error("Erro ao carregar movimentações:", error);
  }
}

// Adiciona (Compra) ou subtrai (Venda) unidades de um produto no banco
async function movimentarEstoque(productId, tipo, quantidade) {
  if (!currentUser) return;

  const qtd = Number(quantidade);
  // Bloqueia entradas e saídas fora da faixa permitida antes de chamar a API.
  if (!Number.isInteger(qtd) || qtd < 1 || qtd > 50000) {
    mostrarFeedbackTabela("Informe uma quantidade inteira entre 1 e 50.000 unidades.", true);
    return;
  }

  try {
    const resposta = await fetch(`${API_URL}/api/produtos/${productId}/movimentar`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        usuario_id: Number(currentUser.id),
        tipo,
        quantidade: qtd,
      }),
    });

    const dados = await resposta.json();

    if (resposta.ok) {
      mostrarFeedbackTabela(dados.mensagem, false);
      await loadProductsFromServer();
      await loadMovementsFromServer();
      const updatedProduct = products.find((product) => Number(product.id) === Number(productId));
      if (tipo === "saida" && updatedProduct && Number(updatedProduct.quantidade) <= lowStockLimit) {
        showStockNotification(updatedProduct);
      }
    } else {
      mostrarFeedbackTabela(dados.erro || "Não foi possível atualizar o estoque.", true);
    }
  } catch (error) {
    console.error("Erro ao movimentar estoque:", error);
    mostrarFeedbackTabela("Erro ao conectar com o servidor.", true);
  }
}

// Remove um produto do banco SQLite
async function removeProduct(productId) {
  if (!currentUser) return;

  try {
    const resposta = await fetch(
      `${API_URL}/api/produtos/${productId}?usuario_id=${encodeURIComponent(currentUser.id)}`,
      { method: "DELETE" }
    );

    if (resposta.ok) {
      mostrarFeedbackTabela("Produto removido do estoque.", false);
      await loadProductsFromServer();
      await loadMovementsFromServer();
    } else {
      mostrarFeedbackTabela("Não foi possível remover o produto.", true);
    }
  } catch (error) {
    console.error("Erro ao remover produto:", error);
    mostrarFeedbackTabela("Erro ao conectar com o servidor.", true);
  }
}

// Desenha a tabela de produtos mantendo o layout do stock2
function renderProducts() {
  productList.replaceChildren();
  productEmptyState.hidden = products.length > 0;
  productCount.textContent = `${products.length} ${products.length === 1 ? "produto" : "produtos"}`;

  products.forEach((product) => {
    const row = document.createElement("tr");
    row.className = "produto-linha";

    // Coluna 1: Miniatura + Nome
    const productCell = document.createElement("td");
    productCell.className = "produto-identificacao";
    const photo = document.createElement("img");
    photo.className = "produto-miniatura";
    photo.alt = "";
    if (typeof product.foto === "string" && product.foto.startsWith("data:image/")) {
      photo.src = product.foto;
    } else {
      photo.hidden = true;
    }
    const name = document.createElement("span");
    name.textContent = product.nome;
    productCell.append(photo, name);
    const quantidadeAtual = Number(product.quantidade);
    if (quantidadeAtual <= lowStockLimit) {
      const restockTag = document.createElement("span");
      restockTag.className = "estoque-repor-tag";
      restockTag.textContent = "Repor estoque";
      productCell.appendChild(restockTag);
    }

    // Coluna 2: Categoria
    const categoryCell = document.createElement("td");
    categoryCell.textContent = product.categoria;

    // Coluna 3: Marca
    const brandCell = document.createElement("td");
    brandCell.textContent = product.marca;

    // Coluna 4: Quantidade
    const quantityCell = document.createElement("td");
    quantityCell.textContent = String(quantidadeAtual);
    if (quantidadeAtual <= lowStockLimit) {
      quantityCell.classList.add("estoque-quantidade-baixa");
    }

    // Coluna 5: Valor unitário
    const priceCell = document.createElement("td");
    priceCell.textContent = formatProductPrice(product.valor);

    // Coluna 6: Ações (Quantidade + Compra + Venda + Remover)
    const actionCell = document.createElement("td");
    const actionsWrapper = document.createElement("div");
    actionsWrapper.style.display = "flex";
    actionsWrapper.style.alignItems = "center";
    actionsWrapper.style.gap = "0.75rem";
    actionsWrapper.style.flexWrap = "wrap";

    const qtdInput = document.createElement("input");
    qtdInput.type = "number";
    qtdInput.min = "1";
    qtdInput.max = "50000";
    qtdInput.value = "1";
    qtdInput.title = "Quantidade para entrada ou saída";
    qtdInput.setAttribute("aria-label", `Quantidade para movimentar ${product.nome}`);
    qtdInput.style.width = "54px";
    qtdInput.style.padding = "0.3rem 0.4rem";
    qtdInput.style.borderRadius = "6px";
    qtdInput.style.border = "1px solid rgba(255, 255, 255, 0.2)";
    qtdInput.style.background = "rgba(255, 255, 255, 0.06)";
    qtdInput.style.color = "inherit";
    qtdInput.style.fontSize = "0.85rem";

    const buyButton = document.createElement("button");
    buyButton.className = "produto-remover";
    buyButton.type = "button";
    buyButton.textContent = "+ Entrada";
    buyButton.title = "Adicionar unidades (Compra)";
    buyButton.style.borderColor = "#10b981";
    buyButton.style.color = "#10b981";
    buyButton.addEventListener("click", () => movimentarEstoque(product.id, "entrada", qtdInput.value));

    const sellButton = document.createElement("button");
    sellButton.className = "produto-remover";
    sellButton.type = "button";
    sellButton.textContent = "- Saída";
    sellButton.title = "Retirar unidades (Venda)";
    sellButton.style.borderColor = "#f59e0b";
    sellButton.style.color = "#f59e0b";
    sellButton.addEventListener("click", () => movimentarEstoque(product.id, "saida", qtdInput.value));

    const movementsWrapper = document.createElement("div");
    movementsWrapper.style.display = "flex";
    movementsWrapper.style.alignItems = "center";
    movementsWrapper.style.gap = "0.65rem";
    movementsWrapper.append(buyButton, sellButton);

    const deleteButton = document.createElement("button");
    deleteButton.className = "produto-remover";
    deleteButton.type = "button";
    deleteButton.textContent = "Remover";
    deleteButton.setAttribute("aria-label", `Remover ${product.nome}`);
    deleteButton.addEventListener("click", () => removeProduct(product.id));

    actionsWrapper.append(qtdInput, movementsWrapper, deleteButton);
    actionCell.append(actionsWrapper);

    row.append(productCell, categoryCell, brandCell, quantityCell, priceCell, actionCell);
    productList.appendChild(row);
  });
}

function closeProductForm() {
  productForm.reset();
  productForm.hidden = true;
  mostrarFeedbackProduto("");
  productPhotoPreview.replaceChildren("+");
  productPhotoPreview.classList.remove("com-imagem");
}

function readProductPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Não foi possível ler a imagem selecionada."));
        return;
      }
      resolve(reader.result);
    });
    reader.addEventListener("error", () => {
      reject(reader.error || new Error("Não foi possível ler a imagem selecionada."));
    });
    reader.readAsDataURL(file);
  });
}

openProductFormButton.addEventListener("click", () => {
  productForm.hidden = false;
  mostrarFeedbackProduto("");
  document.getElementById("produto-nome").focus();
});

cancelProductFormButton.addEventListener("click", closeProductForm);

productPhotoInput.addEventListener("change", async () => {
  const [file] = productPhotoInput.files;
  if (!file) {
    productPhotoPreview.replaceChildren("+");
    productPhotoPreview.classList.remove("com-imagem");
    return;
  }

  if (!file.type.startsWith("image/")) {
    productPhotoInput.value = "";
    mostrarFeedbackProduto("Selecione um arquivo de imagem válido.", "erro");
    return;
  }

  try {
    const photoData = await readProductPhoto(file);
    const preview = document.createElement("img");
    preview.src = photoData;
    preview.alt = "";
    productPhotoPreview.replaceChildren(preview);
    productPhotoPreview.classList.add("com-imagem");
    mostrarFeedbackProduto("");
  } catch (error) {
    console.error("Não foi possível carregar a foto do produto.", error);
    mostrarFeedbackProduto("Não foi possível abrir a imagem selecionada.", "erro");
  }
});

// Envia o novo produto para o banco SQLite
productForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  mostrarFeedbackProduto("");

  const nome = document.getElementById("produto-nome").value.trim();
  const categoria = document.getElementById("produto-categoria").value.trim();
  const marca = document.getElementById("produto-marca").value.trim();
  const quantidadeRaw = document.getElementById("produto-quantidade").value.trim();
  const valorRaw = document.getElementById("produto-valor").value.trim();
  const quantidade = Number(quantidadeRaw);
  const valor = Number(valorRaw);

  if (!nome || !categoria || !marca) {
    mostrarFeedbackProduto("Preencha nome, categoria e marca do produto.", "erro");
    return;
  }

  // Confere os limites de quantidade e valor e exibe o alerta em vermelho.
  if (!quantidadeRaw || !Number.isInteger(quantidade) || quantidade < 1 || quantidade > 50000) {
    mostrarFeedbackProduto("A quantidade deve ser um número inteiro entre 1 e 50.000 unidades.", "erro");
    document.getElementById("produto-quantidade").focus();
    return;
  }

  if (!valorRaw || !Number.isFinite(valor) || valor < 0.05 || valor > 50000) {
    mostrarFeedbackProduto("O valor unitário deve ficar entre R$ 0,05 e R$ 50.000,00.", "erro");
    document.getElementById("produto-valor").focus();
    return;
  }

  const [photoFile] = productPhotoInput.files;
  let foto = "";
  try {
    if (photoFile) foto = await readProductPhoto(photoFile);
  } catch (error) {
    console.error("Não foi possível carregar a foto do produto.", error);
    mostrarFeedbackProduto("Não foi possível abrir a imagem selecionada.", "erro");
    return;
  }

  const novoProduto = {
    usuario_id: Number(currentUser.id),
    nome,
    categoria,
    marca,
    quantidade,
    valor,
    foto,
  };

  mostrarFeedbackProduto("Salvando produto...", "info");

  try {
    const resposta = await fetch(`${API_URL}/api/produtos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(novoProduto),
    });

    const dados = await resposta.json();

    if (resposta.status === 201) {
      closeProductForm();
      mostrarFeedbackTabela(`Produto "${novoProduto.nome}" cadastrado com sucesso!`, false);
      await loadProductsFromServer();
      await loadMovementsFromServer();
      if (quantidade <= lowStockLimit) {
        showStockNotification(novoProduto);
      }
    } else {
      mostrarFeedbackProduto(dados.erro || "Erro ao cadastrar produto.", "erro");
    }
  } catch (error) {
    console.error("Erro ao salvar produto:", error);
    mostrarFeedbackProduto("Erro ao conectar com o servidor.", "erro");
  }
});

// Carrega os produtos e movimentações da conta ao abrir a página
loadProductsFromServer();
loadMovementsFromServer();

// Faz as duas luzes flutuarem lentamente em direções opostas.
if (typeof gsap !== "undefined") {
  gsap.to(".orb-roxo", {
    x: 34,
    y: -24,
    scale: 1.12,
    duration: 6,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
  });
  gsap.to(".orb-ciano", {
    x: -38,
    y: 28,
    scale: 1.14,
    duration: 7.5,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
  });
}

// Anima as boas-vindas com cores neon e uma onda vertical leve.
if (typeof gsap !== "undefined" && typeof SplitText !== "undefined") {
  gsap.registerPlugin(SplitText);
  const saudacao = new SplitText(".nome", { type: "chars" });
  const boasVindas = new SplitText(".perfil-boas-vindas", { type: "chars" });
  const descricao = new SplitText(".perfil-descricao", { type: "words" });

  const animarCoresNeon = (letras) => {
    gsap.fromTo(
      letras,
      { opacity: 0, y: 8, color: "#a855f7" },
      {
        opacity: 1,
        y: 0,
        duration: 0.45,
        stagger: 0.035,
        ease: "power2.out",
      }
    );

    // Repete o ciclo de cores em loop, com uma oscilação leve nas letras.
    gsap.timeline({ delay: 0.45, repeat: -1, defaults: { ease: "sine.inOut" } })
      .to(letras, {
        color: "#10f3a7",
        y: -4,
        duration: 1.6,
        stagger: { each: 0.035, from: "start" },
      })
      .to(letras, {
        color: "#38bdf8",
        y: 0,
        duration: 1.6,
        stagger: { each: 0.035, from: "start" },
      })
      .to(letras, {
        color: "#a855f7",
        y: -4,
        duration: 1.6,
        stagger: { each: 0.035, from: "start" },
      })
      .to(letras, {
        y: 0,
        duration: 1.6,
        stagger: { each: 0.035, from: "start" },
      });
  };

  animarCoresNeon(saudacao.chars);
  animarCoresNeon(boasVindas.chars);
  gsap.fromTo(
    descricao.words,
    { opacity: 0, y: 5 },
    { opacity: 1, y: 0, duration: 0.5, stagger: 0.04, ease: "power2.out" }
  );
}

if (typeof gsap !== "undefined") {
  // Mantém a animação da Home suave também quando SplitText não estiver disponível.
  if (typeof SplitText === "undefined") {
    gsap.fromTo(
      ".perfil-boas-vindas",
      { opacity: 0, y: -4 },
      { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }
    );
  }
}