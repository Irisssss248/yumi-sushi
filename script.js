/**
 * YUMI SUSHI - JAVASCRIPT PRINCIPAL
 * Funcionalidades interativas da página inicial (Home)
 * Vanilla JS sem dependências externas.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Inicialização de todos os módulos da interface
  initHeaderScroll();
  initMobileDrawer();
  initActiveNavOnScroll();
  initCategoryFilters();
  initCartInteractions();
  initCheckoutFlow();
});

/* ==========================================================================
   1. CABEÇALHO COM EFEITO DE SCROLL
   Adiciona sombra e fundo mais opaco ao rolar a página
   ========================================================================== */
function initHeaderScroll() {
  const header = document.getElementById('header');
  if (!header) return;

  const handleScroll = () => {
    if (window.scrollY > 30) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();
}

/* ==========================================================================
   2. MENU MOBILE DRAWER
   Abertura e fechamento fluido do menu em telas menores
   ========================================================================== */
function initMobileDrawer() {
  const menuToggle = document.getElementById('menu-toggle');
  const closeDrawer = document.getElementById('close-drawer');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const backdrop = document.getElementById('drawer-backdrop');
  const drawerLinks = document.querySelectorAll('.drawer-link');

  if (!menuToggle || !mobileDrawer || !backdrop) return;

  const openMenu = () => {
    mobileDrawer.classList.add('open');
    backdrop.classList.add('active');
    menuToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden'; // Evita scroll do fundo
  };

  const closeMenu = () => {
    mobileDrawer.classList.remove('open');
    backdrop.classList.remove('active');
    menuToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  };

  menuToggle.addEventListener('click', openMenu);
  if (closeDrawer) closeDrawer.addEventListener('click', closeMenu);
  backdrop.addEventListener('click', closeMenu);

  // Fecha o menu ao clicar em qualquer link interno
  drawerLinks.forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  // Fecha o menu ao pressionar tecla ESC (acessibilidade)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileDrawer.classList.contains('open')) {
      closeMenu();
    }
  });
}

/* ==========================================================================
   3. DESTAQUE AUTOMÁTICO DO LINK ATIVO NA NAVEGAÇÃO
   ========================================================================== */
function initActiveNavOnScroll() {
  const sections = document.querySelectorAll('main section[id], footer[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  if (sections.length === 0 || navLinks.length === 0) return;

  const onScroll = () => {
    const scrollPos = window.scrollY + 120;

    sections.forEach(section => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      const id = section.getAttribute('id');

      if (scrollPos >= top && scrollPos < top + height) {
        navLinks.forEach(link => {
          link.classList.remove('active');
          if (link.getAttribute('href') === `#${id}`) {
            link.classList.add('active');
          }
        });
      }
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
}

/* ==========================================================================
   4. FILTRAGEM DINÂMICA DE PRODUTOS
   ========================================================================== */
function initCategoryFilters() {
  const filterButtons = document.querySelectorAll('.filter-btn');
  const productCards = document.querySelectorAll('.product-card');
  const categoryCards = document.querySelectorAll('.category-card');

  if (filterButtons.length === 0 || productCards.length === 0) return;

  // Função para aplicar o filtro por categoria
  const applyFilter = (filterValue) => {
    // Atualiza estado visual dos botões de filtro
    filterButtons.forEach(btn => {
      if (btn.dataset.filter === filterValue) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    // Filtra os cards de produto com transição suave
    productCards.forEach(card => {
      const category = card.dataset.itemCategory;
      if (filterValue === 'all' || category === filterValue) {
        card.style.display = 'flex';
        setTimeout(() => {
          card.style.opacity = '1';
          card.style.transform = 'translateY(0)';
        }, 30);
      } else {
        card.style.opacity = '0';
        card.style.transform = 'translateY(15px)';
        setTimeout(() => {
          card.style.display = 'none';
        }, 200);
      }
    });
  };

  // Evento de clique nos botões de filtro
  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter;
      applyFilter(filter);
    });
  });

  // Conectar os cards da Seção de Categorias aos filtros de produtos
  categoryCards.forEach(card => {
    card.addEventListener('click', (e) => {
      const category = card.dataset.category;
      if (category) {
        // Se a categoria existir nos filtros, ativa o filtro correspondente
        const matchingBtn = document.querySelector(`.filter-btn[data-filter="${category}"]`);
        if (matchingBtn) {
          applyFilter(category);
        } else {
          applyFilter('all');
        }
      }
    });
  });
}

/* ==========================================================================
   5. GERENCIAMENTO COMPLETO DO CARRINHO DE COMPRAS
   - Persistência com localStorage
   - Estado reativo com contadores e somatórios
   - Painel lateral (drawer) responsivo com estado vazio e controles de quantidade
   ========================================================================== */
function initCartInteractions() {
  const STORAGE_KEY = 'yumi_sushi_cart';

  // Elementos do DOM
  const cartButton = document.getElementById('cart-button');
  const cartCounterEl = document.getElementById('cart-counter');
  const cartDrawer = document.getElementById('cart-drawer');
  const cartBackdrop = document.getElementById('cart-backdrop');
  const cartCloseBtn = document.getElementById('cart-close-btn');
  const cartContinueBtn = document.getElementById('cart-continue-btn');
  const cartEmptyState = document.getElementById('cart-empty');
  const cartEmptyCta = document.getElementById('cart-empty-cta');
  const cartContentWrapper = document.getElementById('cart-content-wrapper');
  const cartItemsList = document.getElementById('cart-items-list');
  const cartDrawerCount = document.getElementById('cart-drawer-count');
  const cartSubtotalEl = document.getElementById('cart-subtotal');
  const cartTotalEl = document.getElementById('cart-total');
  const addButtons = document.querySelectorAll('.btn-add-cart');
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toast-message');
  let toastTimer = null;

  // Carrega carrinho do localStorage
  const loadCart = () => {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Erro ao ler carrinho do localStorage:', e);
      return [];
    }
  };

  // Salva carrinho no localStorage
  const saveCart = (cart) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch (e) {
      console.error('Erro ao salvar carrinho no localStorage:', e);
    }
  };

  // Formatação em Real Brasileiro (BRL)
  const formatCurrency = (val) => {
    return Number(val).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  };

  // Notificação Toast
  const showToast = (title, message) => {
    if (!toast) return;

    if (toastTimer) clearTimeout(toastTimer);

    const titleEl = toast.querySelector('.toast-title');
    if (titleEl) titleEl.textContent = title;
    if (toastMessage) toastMessage.textContent = message;

    toast.classList.add('show');

    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 3200);
  };

  // Abre o painel lateral do carrinho
  const openCart = () => {
    if (!cartDrawer || !cartBackdrop) return;
    cartDrawer.classList.add('open');
    cartBackdrop.classList.add('active');
    cartDrawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };

  // Fecha o painel lateral do carrinho
  const closeCart = () => {
    if (!cartDrawer || !cartBackdrop) return;
    cartDrawer.classList.remove('open');
    cartBackdrop.classList.remove('active');
    cartDrawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  // Renderiza a interface do carrinho e atualiza contadores
  const renderCart = () => {
    const cart = loadCart();
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    // Atualiza contadores no cabeçalho e no drawer
    if (cartCounterEl) {
      cartCounterEl.textContent = totalItems;
    }
    if (cartDrawerCount) {
      cartDrawerCount.textContent = totalItems;
    }

    // Alterna entre estado vazio e lista de itens
    if (cart.length === 0) {
      if (cartEmptyState) cartEmptyState.classList.remove('hidden');
      if (cartContentWrapper) cartContentWrapper.classList.add('hidden');
      return;
    }

    if (cartEmptyState) cartEmptyState.classList.add('hidden');
    if (cartContentWrapper) cartContentWrapper.classList.remove('hidden');

    // Renderiza cada item do carrinho
    if (cartItemsList) {
      cartItemsList.innerHTML = cart.map(item => {
        const itemSubtotal = item.price * item.quantity;
        return `
          <div class="cart-item" data-id="${item.id}">
            <img src="${item.image}" alt="${item.name}" class="cart-item-img" loading="lazy">
            <div class="cart-item-info">
              <div class="cart-item-top">
                <h4 class="cart-item-title">${item.name}</h4>
                <button class="cart-item-remove" data-id="${item.id}" aria-label="Remover ${item.name} do carrinho" title="Remover item">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  </svg>
                </button>
              </div>
              <span class="cart-item-unit-price">${formatCurrency(item.price)} cada</span>
              <div class="cart-item-bottom">
                <div class="cart-qty-controls">
                  <button class="qty-btn btn-qty-minus" data-id="${item.id}" aria-label="Diminuir quantidade de ${item.name}">−</button>
                  <span class="qty-display">${item.quantity}</span>
                  <button class="qty-btn btn-qty-plus" data-id="${item.id}" aria-label="Aumentar quantidade de ${item.name}">+</button>
                </div>
                <span class="cart-item-subtotal">${formatCurrency(itemSubtotal)}</span>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    // Atualiza totais
    if (cartSubtotalEl) cartSubtotalEl.textContent = formatCurrency(totalPrice);
    if (cartTotalEl) cartTotalEl.textContent = formatCurrency(totalPrice);
  };

  // Adiciona produto ao carrinho
  const addToCart = (product) => {
    const cart = loadCart();
    const existingIndex = cart.findIndex(item => item.id === product.id);

    if (existingIndex > -1) {
      cart[existingIndex].quantity += 1;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        quantity: 1
      });
    }

    saveCart(cart);
    renderCart();

    // Pulso no badge do carrinho
    if (cartCounterEl) {
      cartCounterEl.style.transform = 'scale(1.35)';
      setTimeout(() => {
        cartCounterEl.style.transform = 'scale(1)';
      }, 200);
    }

    showToast('Prato Adicionado!', `${product.name} foi adicionado ao seu pedido.`);
  };

  // Atualiza quantidade (+1 ou -1)
  const updateQuantity = (id, delta) => {
    let cart = loadCart();
    const itemIndex = cart.findIndex(item => item.id === id);

    if (itemIndex > -1) {
      cart[itemIndex].quantity += delta;
      if (cart[itemIndex].quantity <= 0) {
        const removedName = cart[itemIndex].name;
        cart.splice(itemIndex, 1);
        showToast('Item Removido', `${removedName} foi retirado do carrinho.`);
      }
      saveCart(cart);
      renderCart();
    }
  };

  // Remove produto do carrinho
  const removeItem = (id) => {
    let cart = loadCart();
    const item = cart.find(i => i.id === id);
    if (item) {
      const removedName = item.name;
      cart = cart.filter(i => i.id !== id);
      saveCart(cart);
      renderCart();
      showToast('Item Removido', `${removedName} foi retirado do carrinho.`);
    }
  };

  // --- EVENT LISTENERS ---

  // Botões "Adicionar" dos produtos na página
  addButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();

      const id = btn.dataset.id;
      const name = btn.dataset.name || 'Prato Yumi Sushi';
      const price = parseFloat(btn.dataset.price) || 0;
      const card = btn.closest('.product-card');
      const image = btn.dataset.image || card?.querySelector('.product-image')?.src || '';

      addToCart({ id, name, price, image });

      // Feedback visual no próprio botão
      const originalHTML = btn.innerHTML;
      btn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        <span>Adicionado!</span>
      `;
      btn.style.backgroundColor = 'var(--color-red)';
      btn.style.color = '#FFFFFF';

      setTimeout(() => {
        btn.innerHTML = originalHTML;
        btn.style.backgroundColor = '';
        btn.style.color = '';
      }, 1400);
    });
  });

  // Abertura e fechamento do painel do carrinho
  if (cartButton) {
    cartButton.addEventListener('click', (e) => {
      e.preventDefault();
      openCart();
    });
  }

  if (cartCloseBtn) cartCloseBtn.addEventListener('click', closeCart);
  if (cartBackdrop) cartBackdrop.addEventListener('click', closeCart);
  if (cartContinueBtn) cartContinueBtn.addEventListener('click', closeCart);

  // Botão "Finalizar Pedido" dentro do carrinho
  const cartCheckoutBtn = document.getElementById('cart-checkout-btn');
  if (cartCheckoutBtn) {
    cartCheckoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const cart = loadCart();
      if (cart.length === 0) {
        showToast('Carrinho Vazio', 'Adicione delícias ao seu pedido antes de prosseguir.');
        return;
      }
      closeCart();
      if (window.YumiCheckout && window.YumiCheckout.openCheckout) {
        window.YumiCheckout.openCheckout();
      }
    });
  }

  // Botão "Ver Cardápio" no estado vazio
  if (cartEmptyCta) {
    cartEmptyCta.addEventListener('click', () => {
      closeCart();
      const target = document.getElementById('populares');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  // Ações nos itens do carrinho (delegação de eventos)
  if (cartItemsList) {
    cartItemsList.addEventListener('click', (e) => {
      const target = e.target;

      // Botão Aumentar
      const plusBtn = target.closest('.btn-qty-plus');
      if (plusBtn) {
        const id = plusBtn.dataset.id;
        updateQuantity(id, 1);
        return;
      }

      // Botão Diminuir
      const minusBtn = target.closest('.btn-qty-minus');
      if (minusBtn) {
        const id = minusBtn.dataset.id;
        updateQuantity(id, -1);
        return;
      }

      // Botão Remover
      const removeBtn = target.closest('.cart-item-remove');
      if (removeBtn) {
        const id = removeBtn.dataset.id;
        removeItem(id);
        return;
      }
    });
  }

  // Tecla ESC para fechar o carrinho
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && cartDrawer?.classList.contains('open')) {
      closeCart();
    }
  });

  // Render inicial para restaurar dados salvos no localStorage
  renderCart();

  // Expõe métodos utilitários do carrinho para integração com o checkout
  window.YumiCart = {
    loadCart,
    saveCart,
    renderCart,
    openCart,
    closeCart,
    formatCurrency,
    showToast,
  };
}

/* ==========================================================================
   6. FLUXO DE FINALIZAÇÃO DE COMPRA (CHECKOUT & SUCESSO)
   - Validações de campos obrigatórios
   - Opções dinâmicas de pagamento (Pix simulado, Dinheiro com troco, Cartões)
   - Resumo financeiro com taxa de entrega fictícia
   - Tela de confirmação e sucesso com número fictício de pedido
   ========================================================================== */
function initCheckoutFlow() {
  const DELIVERY_FEE = 8.00; // Taxa de entrega fictícia em R$

  // Elementos do Modal de Checkout
  const checkoutModal = document.getElementById('checkout-modal');
  const checkoutOverlay = document.getElementById('checkout-modal-overlay');
  const checkoutCloseBtn = document.getElementById('checkout-close-btn');
  const checkoutBackBtn = document.getElementById('checkout-back-to-cart-btn');
  const checkoutCancelBtn = document.getElementById('checkout-cancel-btn');
  const checkoutConfirmBtn = document.getElementById('checkout-confirm-btn');
  const checkoutForm = document.getElementById('checkout-form');
  const checkoutAlert = document.getElementById('checkout-alert');

  // Elementos do Resumo do Checkout
  const checkoutItemsList = document.getElementById('checkout-items-list');
  const checkoutSubtotalEl = document.getElementById('checkout-subtotal');
  const checkoutDeliveryFeeEl = document.getElementById('checkout-delivery-fee');
  const checkoutTotalEl = document.getElementById('checkout-total');

  // Inputs do Formulário
  const clientNameInput = document.getElementById('client-name');
  const clientPhoneInput = document.getElementById('client-phone');
  const addressCepInput = document.getElementById('address-cep');
  const addressNeighborhoodInput = document.getElementById('address-neighborhood');
  const addressStreetInput = document.getElementById('address-street');
  const addressNumberInput = document.getElementById('address-number');
  const addressComplementInput = document.getElementById('address-complement');
  const addressReferenceInput = document.getElementById('address-reference');

  // Opções de Pagamento
  const paymentMethodRadios = document.querySelectorAll('input[name="paymentMethod"]');
  const pixContextBox = document.getElementById('pix-context-box');
  const cashContextBox = document.getElementById('cash-context-box');
  const cardContextBox = document.getElementById('card-context-box');

  // Opções de Troco em Dinheiro
  const changeRequiredRadios = document.querySelectorAll('input[name="changeRequired"]');
  const changeInputGroup = document.getElementById('change-input-group');
  const changeValueInput = document.getElementById('change-value');

  // Elementos do Modal de Sucesso
  const successModal = document.getElementById('order-success-modal');
  const successOrderCode = document.getElementById('success-order-code');
  const successDeliveryTime = document.getElementById('success-delivery-time');
  const successPayment = document.getElementById('success-payment');
  const successAddress = document.getElementById('success-address');
  const successClient = document.getElementById('success-client');
  const successSummaryItems = document.getElementById('success-summary-items');
  const successFinalPrice = document.getElementById('success-final-price');
  const successNewOrderBtn = document.getElementById('success-new-order-btn');

  // Formatação de Moeda
  const formatCurrency = (val) => {
    return Number(val).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  };

  // Abre a tela de checkout e calcula totais
  const openCheckout = () => {
    const cart = window.YumiCart ? window.YumiCart.loadCart() : [];
    if (cart.length === 0) {
      if (window.YumiCart) {
        window.YumiCart.showToast('Carrinho Vazio', 'Adicione delícias ao carrinho para finalizar seu pedido.');
      }
      return;
    }

    // Calcula Subtotal e Total Geral com taxa de entrega
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const total = subtotal + DELIVERY_FEE;

    // Atualiza resumo financeiro
    if (checkoutSubtotalEl) checkoutSubtotalEl.textContent = formatCurrency(subtotal);
    if (checkoutDeliveryFeeEl) checkoutDeliveryFeeEl.textContent = formatCurrency(DELIVERY_FEE);
    if (checkoutTotalEl) checkoutTotalEl.textContent = formatCurrency(total);

    // Renderiza a lista compacta de produtos no resumo
    if (checkoutItemsList) {
      checkoutItemsList.innerHTML = cart.map(item => {
        const itemSubtotal = item.price * item.quantity;
        return `
          <div class="checkout-item-row">
            <div class="checkout-item-details">
              <img src="${item.image}" alt="${item.name}" class="checkout-item-thumb" loading="lazy">
              <div class="checkout-item-info">
                <span class="checkout-item-name" title="${item.name}">${item.name}</span>
                <span class="checkout-item-qty">${item.quantity}x ${formatCurrency(item.price)}</span>
              </div>
            </div>
            <span class="checkout-item-price">${formatCurrency(itemSubtotal)}</span>
          </div>
        `;
      }).join('');
    }

    // Limpa alertas e erros anteriores
    clearAllErrors();

    if (checkoutModal) {
      checkoutModal.classList.add('open');
      checkoutModal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }
  };

  // Fecha o checkout
  const closeCheckout = () => {
    if (checkoutModal) {
      checkoutModal.classList.remove('open');
      checkoutModal.setAttribute('aria-hidden', 'true');
    }
    if (!successModal?.classList.contains('open')) {
      document.body.style.overflow = '';
    }
  };

  // Limpa estados de erro do formulário
  const clearAllErrors = () => {
    const errorGroups = document.querySelectorAll('.form-group.has-error');
    errorGroups.forEach(group => group.classList.remove('has-error'));
    if (checkoutAlert) checkoutAlert.classList.add('hidden');
  };

  // Máscaras amigáveis para campos de telefone e CEP
  if (clientPhoneInput) {
    clientPhoneInput.addEventListener('input', (e) => {
      let v = e.target.value.replace(/\D/g, '');
      if (v.length > 11) v = v.slice(0, 11);
      if (v.length > 10) {
        e.target.value = `(${v.slice(0, 2)}) ${v.slice(2, 7)}-${v.slice(7)}`;
      } else if (v.length > 6) {
        e.target.value = `(${v.slice(0, 2)}) ${v.slice(2, 6)}-${v.slice(6)}`;
      } else if (v.length > 2) {
        e.target.value = `(${v.slice(0, 2)}) ${v.slice(2)}`;
      } else if (v.length > 0) {
        e.target.value = `(${v}`;
      } else {
        e.target.value = '';
      }
    });
  }

  if (addressCepInput) {
    addressCepInput.addEventListener('input', (e) => {
      let v = e.target.value.replace(/\D/g, '');
      if (v.length > 8) v = v.slice(0, 8);
      if (v.length > 5) {
        e.target.value = `${v.slice(0, 5)}-${v.slice(5)}`;
      } else {
        e.target.value = v;
      }
    });
  }

  // Remove erro dinamicamente ao digitar no campo
  const inputsToValidate = [
    clientNameInput,
    clientPhoneInput,
    addressCepInput,
    addressNeighborhoodInput,
    addressStreetInput,
    addressNumberInput,
    changeValueInput,
  ];

  inputsToValidate.forEach(input => {
    if (input) {
      input.addEventListener('input', () => {
        const group = input.closest('.form-group');
        if (group && group.classList.contains('has-error')) {
          group.classList.remove('has-error');
        }
      });
    }
  });

  // Controle de alternância das formas de pagamento
  paymentMethodRadios.forEach(radio => {
    radio.addEventListener('change', () => {
      const selected = radio.value;

      // Pix
      if (pixContextBox) {
        if (selected === 'pix') pixContextBox.classList.remove('hidden');
        else pixContextBox.classList.add('hidden');
      }

      // Dinheiro
      if (cashContextBox) {
        if (selected === 'cash') cashContextBox.classList.remove('hidden');
        else cashContextBox.classList.add('hidden');
      }

      // Cartões (Crédito ou Débito)
      if (cardContextBox) {
        if (selected === 'credit' || selected === 'debit') cardContextBox.classList.remove('hidden');
        else cardContextBox.classList.add('hidden');
      }
    });
  });

  // Controle do campo de troco em Dinheiro
  changeRequiredRadios.forEach(radio => {
    radio.addEventListener('change', () => {
      if (changeInputGroup) {
        if (radio.value === 'yes') {
          changeInputGroup.classList.remove('hidden');
          if (changeValueInput) changeValueInput.focus();
        } else {
          changeInputGroup.classList.add('hidden');
          changeInputGroup.classList.remove('has-error');
          if (changeValueInput) changeValueInput.value = '';
        }
      }
    });
  });

  // Validação dos campos obrigatórios
  const validateForm = () => {
    let isValid = true;
    let firstInvalidField = null;

    const setFieldError = (input, isError) => {
      if (!input) return;
      const group = input.closest('.form-group');
      if (!group) return;

      if (isError) {
        group.classList.add('has-error');
        isValid = false;
        if (!firstInvalidField) firstInvalidField = input;
      } else {
        group.classList.remove('has-error');
      }
    };

    // 1. Nome completo (mínimo 3 caracteres)
    const nameVal = clientNameInput?.value.trim() || '';
    setFieldError(clientNameInput, nameVal.length < 3);

    // 2. Telefone (mínimo 10 dígitos com DDD)
    const phoneDigits = (clientPhoneInput?.value || '').replace(/\D/g, '');
    setFieldError(clientPhoneInput, phoneDigits.length < 10);

    // 3. CEP (exatos 8 dígitos)
    const cepDigits = (addressCepInput?.value || '').replace(/\D/g, '');
    setFieldError(addressCepInput, cepDigits.length !== 8);

    // 4. Bairro
    const neighborhoodVal = addressNeighborhoodInput?.value.trim() || '';
    setFieldError(addressNeighborhoodInput, neighborhoodVal.length < 2);

    // 5. Rua / Logradouro
    const streetVal = addressStreetInput?.value.trim() || '';
    setFieldError(addressStreetInput, streetVal.length < 3);

    // 6. Número
    const numberVal = addressNumberInput?.value.trim() || '';
    setFieldError(addressNumberInput, numberVal.length < 1);

    // 7. Se pagamento for em Dinheiro e optou por troco, exigir valor
    const selectedPayment = document.querySelector('input[name="paymentMethod"]:checked')?.value;
    const needChange = document.querySelector('input[name="changeRequired"]:checked')?.value;

    if (selectedPayment === 'cash' && needChange === 'yes') {
      const changeVal = changeValueInput?.value.trim() || '';
      setFieldError(changeValueInput, changeVal.length === 0);
    }

    if (!isValid) {
      if (checkoutAlert) checkoutAlert.classList.remove('hidden');
      if (firstInvalidField) {
        firstInvalidField.focus();
        firstInvalidField.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } else {
      if (checkoutAlert) checkoutAlert.classList.add('hidden');
    }

    return isValid;
  };

  // Confirmação do Pedido
  const confirmOrder = () => {
    const isFormValid = validateForm();
    if (!isFormValid) return;

    const cart = window.YumiCart ? window.YumiCart.loadCart() : [];
    if (cart.length === 0) {
      closeCheckout();
      return;
    }

    // Gera número de pedido fictício único (ex: #YM-7824)
    const randomCode = `#YM-${Math.floor(1000 + Math.random() * 9000)}`;

    // Monta texto da forma de pagamento
    const paymentRadio = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'pix';
    let paymentText = 'Pix (Simulação Acadêmica)';

    if (paymentRadio === 'credit') {
      paymentText = 'Cartão de Crédito (Na entrega)';
    } else if (paymentRadio === 'debit') {
      paymentText = 'Cartão de Débito (Na entrega)';
    } else if (paymentRadio === 'cash') {
      const needChange = document.querySelector('input[name="changeRequired"]:checked')?.value;
      const changeVal = changeValueInput?.value.trim();
      if (needChange === 'yes' && changeVal) {
        paymentText = `Dinheiro (Troco para ${changeVal})`;
      } else {
        paymentText = 'Dinheiro (Sem necessidade de troco)';
      }
    }

    // Monta endereço completo
    const street = addressStreetInput?.value.trim() || '';
    const number = addressNumberInput?.value.trim() || '';
    const neighborhood = addressNeighborhoodInput?.value.trim() || '';
    const complement = addressComplementInput?.value.trim();
    const reference = addressReferenceInput?.value.trim();
    const cep = addressCepInput?.value.trim() || '';

    let formattedAddress = `${street}, nº ${number}${complement ? ` (${complement})` : ''} - ${neighborhood}, Florianópolis - SC (CEP: ${cep})`;
    if (reference) {
      formattedAddress += ` • Ref: ${reference}`;
    }

    // Dados do cliente
    const clientName = clientNameInput?.value.trim() || 'Cliente';
    const clientPhone = clientPhoneInput?.value.trim() || '';

    // Valores finais
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const finalTotal = subtotal + DELIVERY_FEE;

    // Popula a Tela de Sucesso
    if (successOrderCode) successOrderCode.textContent = randomCode;
    if (successDeliveryTime) successDeliveryTime.textContent = '40 a 60 minutos';
    if (successPayment) successPayment.textContent = paymentText;
    if (successAddress) successAddress.textContent = formattedAddress;
    if (successClient) successClient.textContent = `${clientName} • ${clientPhone}`;
    if (successFinalPrice) successFinalPrice.textContent = formatCurrency(finalTotal);

    // Popula itens na tela de sucesso
    if (successSummaryItems) {
      successSummaryItems.innerHTML = cart.map(item => `
        <div class="success-item-line">
          <span>${item.quantity}x ${item.name}</span>
          <span>${formatCurrency(item.price * item.quantity)}</span>
        </div>
      `).join('');
    }

    // Fecha o modal de checkout
    closeCheckout();

    // Esvazia o carrinho e re-renderiza contadores
    if (window.YumiCart) {
      window.YumiCart.saveCart([]);
      window.YumiCart.renderCart();
    }

    // Abre modal de sucesso
    if (successModal) {
      successModal.classList.add('open');
      successModal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }
  };

  // Fecha o modal de sucesso e reseta para nova compra
  const closeSuccessAndReturnToMenu = () => {
    if (successModal) {
      successModal.classList.remove('open');
      successModal.setAttribute('aria-hidden', 'true');
    }
    document.body.style.overflow = '';

    // Reseta campos do formulário
    if (checkoutForm) checkoutForm.reset();
    clearAllErrors();

    // Volta o radio para Pix
    const defaultRadio = document.querySelector('input[name="paymentMethod"][value="pix"]');
    if (defaultRadio) {
      defaultRadio.checked = true;
      defaultRadio.dispatchEvent(new Event('change'));
    }

    // Rola suavemente até os pratos populares
    const target = document.getElementById('populares');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // --- BINDING DOS EVENTOS DO CHECKOUT ---

  // Botão Confirmar Pedido
  if (checkoutConfirmBtn) {
    checkoutConfirmBtn.addEventListener('click', (e) => {
      e.preventDefault();
      confirmOrder();
    });
  }

  // Botão Voltar ao Carrinho (fecha checkout e reabre o carrinho)
  if (checkoutBackBtn) {
    checkoutBackBtn.addEventListener('click', (e) => {
      e.preventDefault();
      closeCheckout();
      if (window.YumiCart) {
        window.YumiCart.openCart();
      }
    });
  }

  // Fechar checkout pelos botões de fechar ou cancelar
  if (checkoutCloseBtn) checkoutCloseBtn.addEventListener('click', closeCheckout);
  if (checkoutOverlay) checkoutOverlay.addEventListener('click', closeCheckout);
  if (checkoutCancelBtn) checkoutCancelBtn.addEventListener('click', closeCheckout);

  // Botão da Tela de Sucesso para novo pedido
  if (successNewOrderBtn) {
    successNewOrderBtn.addEventListener('click', (e) => {
      e.preventDefault();
      closeSuccessAndReturnToMenu();
    });
  }

  // Tecla ESC para fechar checkout ou sucesso
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (checkoutModal?.classList.contains('open')) {
        closeCheckout();
      } else if (successModal?.classList.contains('open')) {
        closeSuccessAndReturnToMenu();
      }
    }
  });

  // Expõe API do checkout para ser acionada externamente
  window.YumiCheckout = {
    openCheckout,
    closeCheckout,
  };
}
