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
    return;
  }
  localStorage.setItem(profileNameStorageKey, nome);
  if (nomeTitulo) nomeTitulo.textContent = nome;
  if (configNome) configNome.textContent = nome;
  nomeFeedback.textContent = "Nome salvo.";
});

// Atualiza o limite de alerta e recalcula o indicador de estoque baixo.
document.getElementById("form-config-alerta")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const limite = Number(limiteInput.value);
  if (!Number.isInteger(limite) || limite < 0) {
    limiteFeedback.textContent = "Informe um número inteiro igual ou maior que zero.";
    return;
  }
  lowStockLimit = limite;
  localStorage.setItem(lowStockStorageKey, String(lowStockLimit));
  if (statusLimiteLabel) statusLimiteLabel.textContent = `Estoque baixo (até ${lowStockLimit})`;
  updateStatusSummary();
  renderProducts();
  limiteFeedback.textContent = "Limite salvo.";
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

// Baixa uma cópia JSON dos produtos atualmente carregados.
document.getElementById("btn-exportar-estoque")?.addEventListener("click", () => {
  const arquivo = new Blob([JSON.stringify(products, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(arquivo);
  const link = document.createElement("a");
  link.href = url;
  link.download = "estoque-system-flow.json";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// Confirma e remove os produtos de teste usando a rota existente de exclusão.
document.getElementById("btn-resetar-dados")?.addEventListener("click", async (event) => {
  if (!products.length) {
    document.getElementById("config-dados-feedback").textContent = "Não há produtos para remover.";
    return;
  }
  const confirmar = window.confirm(
    `Remover os ${products.length} produtos desta conta? Esta ação não pode ser desfeita.`
  );
  if (!confirmar) {
    return;
  }

  const button = event.currentTarget;
  const feedback = document.getElementById("config-dados-feedback");
  button.disabled = true;
  feedback.textContent = "Removendo produtos...";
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
  } catch (error) {
    console.error("Erro ao resetar os dados de teste:", error);
    feedback.textContent = "Erro ao remover os produtos. Atualize e tente novamente.";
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
    const movementList = document.getElementById("lista-movimentacoes");
    const movementEmpty = document.getElementById("movimentacoes-lista-vazia");

    if (!movementList) return;
    movementList.replaceChildren();
    if (movementEmpty) movementEmpty.hidden = movimentacoes.length > 0;

    movimentacoes.forEach((mov) => {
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
  productFeedback.textContent = "";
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
  productFeedback.textContent = "";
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
    productFeedback.textContent = "Selecione um arquivo de imagem válido.";
    return;
  }

  try {
    const photoData = await readProductPhoto(file);
    const preview = document.createElement("img");
    preview.src = photoData;
    preview.alt = "";
    productPhotoPreview.replaceChildren(preview);
    productPhotoPreview.classList.add("com-imagem");
    productFeedback.textContent = "";
  } catch (error) {
    console.error("Não foi possível carregar a foto do produto.", error);
    productFeedback.textContent = "Não foi possível abrir a imagem selecionada.";
  }
});

// Envia o novo produto para o banco SQLite
productForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  productFeedback.textContent = "";

  const quantidade = Number(document.getElementById("produto-quantidade").value);
  const valor = Number(document.getElementById("produto-valor").value);

  // Confere os limites também no JavaScript, inclusive em envios fora do formulário visual.
  if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 50000) {
    productFeedback.textContent = "A quantidade deve ser um número inteiro entre 1 e 50.000 unidades.";
    return;
  }
  if (!Number.isFinite(valor) || valor < 0.05 || valor > 50000) {
    productFeedback.textContent = "O valor unitário deve ficar entre R$ 0,05 e R$ 50.000,00.";
    return;
  }
  if (!productForm.reportValidity()) return;

  const [photoFile] = productPhotoInput.files;
  let foto = "";
  try {
    if (photoFile) foto = await readProductPhoto(photoFile);
  } catch (error) {
    console.error("Não foi possível carregar a foto do produto.", error);
    productFeedback.textContent = "Não foi possível abrir a imagem selecionada.";
    return;
  }

  const novoProduto = {
    usuario_id: Number(currentUser.id),
    nome: document.getElementById("produto-nome").value.trim(),
    categoria: document.getElementById("produto-categoria").value.trim(),
    marca: document.getElementById("produto-marca").value.trim(),
    quantidade,
    valor,
    foto,
  };

  productFeedback.textContent = "Salvando produto...";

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
      productFeedback.textContent = dados.erro || "Erro ao cadastrar produto.";
    }
  } catch (error) {
    console.error("Erro ao salvar produto:", error);
    productFeedback.textContent = "Erro ao conectar com o servidor.";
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