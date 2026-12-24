let CATEGORIES = [];
let PRODUCTS = [];
let INTELLIGENCES = [];

async function loadData() {
  try {
    const [categoriesRes, productsRes, intelligencesRes] = await Promise.all([
      fetch('/data/categories.json'),
      fetch('/data/products.json'),
      fetch('/data/intelligences.json')
    ]);

    if (!categoriesRes.ok || !productsRes.ok || !intelligencesRes.ok) {
      throw new Error('Failed to load JSON data');
    }

    [CATEGORIES, PRODUCTS, INTELLIGENCES] = await Promise.all([
      categoriesRes.json(),
      productsRes.json(),
      intelligencesRes.json()
    ]);

    console.log(`Loaded ${PRODUCTS.length} products`);
  } catch (error) {
    console.error('Error loading data:', error);
    throw error;
  }
}

let state = {
  category: 'All',
  subcategory: 'All',
  search: '',
  sort: 'default',
  showCn: true,
  cart: [],
  activeProduct: null
};

const els = {
  categoryPills: document.getElementById('category-pills'),
  subcategorySelect: document.getElementById('subcategory-select'),
  sortSelect: document.getElementById('sort-select'),
  catalogSearch: document.getElementById('catalog-search'),
  productGrid: document.getElementById('product-grid'),
  visibleCount: document.getElementById('visible-count'),
  emptyState: document.getElementById('empty-state'),
  resetFiltersBtn: document.getElementById('reset-filters-btn'),
  productModal: document.getElementById('product-modal'),
  closeModalBtn: document.getElementById('close-modal-btn'),
  modalVisual: document.getElementById('modal-visual'),
  modalSkuBadge: document.getElementById('modal-sku-badge'),
  modalCatPill: document.getElementById('modal-cat-pill'),
  modalNameEn: document.getElementById('modal-name-en'),
  modalNameCn: document.getElementById('modal-name-cn'),
  modalSku: document.getElementById('modal-sku'),
  modalDims: document.getElementById('modal-dims'),
  modalSubcat: document.getElementById('modal-subcat'),
  modalAddBtn: document.getElementById('modal-add-btn'),
  modalDescription: document.getElementById('modal-description'),
  openCartBtn: document.getElementById('open-cart-btn'),
  closeCartBtn: document.getElementById('close-cart-btn'),
  cartDrawerOverlay: document.getElementById('cart-drawer-overlay'),
  cartDrawer: document.getElementById('cart-drawer'),
  cartItemsContainer: document.getElementById('cart-items-container'),
  cartBadge: document.getElementById('cart-badge'),
  cartTotalSkus: document.getElementById('cart-total-skus'),
  copyInquiryBtn: document.getElementById('copy-inquiry-btn'),
  clearCartBtn: document.getElementById('clear-cart-btn'),
  toast: document.getElementById('toast'),
  toastMsg: document.getElementById('toast-msg')
};

function escapeCssUrl(url) {
  return String(url || '').replace(/["\\()]/g, '');
}

let toastTimer;
function showToast(msg) {
  els.toastMsg.textContent = msg;
  els.toast.hidden = false;
  requestAnimationFrame(() => {
    els.toast.classList.add('is-visible');
  });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove('is-visible');
    setTimeout(() => {
      if (!els.toast.classList.contains('is-visible')) {
        els.toast.hidden = true;
      }
    }, 260);
  }, 2600);
}

function renderCategoryPills() {
  els.categoryPills.innerHTML = CATEGORIES.map(cat => {
    const isActive = state.category === cat.name;
    const count = cat.id === 'all'
      ? PRODUCTS.length
      : PRODUCTS.filter(p => p.cat === cat.name).length;

    return `
      <button
        type="button"
        data-cat="${cat.name}"
        data-cat-id="${cat.id}"
        class="cat-pill ${isActive ? 'is-active' : ''}"
      >
        <span>${cat.label}</span>
        <span class="cat-pill__count">${count}</span>
      </button>
    `;
  }).join('');

  document.querySelectorAll('.cat-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      state.category = btn.dataset.cat;
      state.subcategory = 'All';
      renderCategoryPills();
      renderSubcategoryOptions();
      renderProducts();
    });
  });
}

function renderSubcategoryOptions() {
  const filtered = state.category === 'All'
    ? PRODUCTS
    : PRODUCTS.filter(p => p.cat === state.category);
  const subcats = [...new Set(filtered.map(p => p.subcat))];
  els.subcategorySelect.innerHTML =
    `<option value="All">All Subcategories (${subcats.length})</option>` +
    subcats.map(s => `<option value="${s}" ${state.subcategory === s ? 'selected' : ''}>${s}</option>`).join('');
}

function getFilteredProducts() {
  const q = state.search.trim().toLowerCase();
  let list = PRODUCTS.filter(p => {
    if (state.category !== 'All' && p.cat !== state.category) return false;
    if (state.subcategory !== 'All' && p.subcat !== state.subcategory) return false;
    if (q) {
      return (
        p.sku.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.nameCn.toLowerCase().includes(q) ||
        p.subcat.toLowerCase().includes(q)
      );
    }
    return true;
  });

  if (state.sort === 'sku-asc') {
    list.sort((a, b) => a.sku.localeCompare(b.sku));
  } else if (state.sort === 'name-asc') {
    list.sort((a, b) => a.nameEn.localeCompare(b.nameEn));
  }
  return list;
}

function renderProducts() {
  const list = getFilteredProducts();
  els.visibleCount.textContent = list.length;

  if (list.length === 0) {
    els.productGrid.innerHTML = '';
    els.emptyState.hidden = false;
    return;
  }
  els.emptyState.hidden = true;

  const fallbackMeta = CATEGORIES.find(c => c.name === 'All') || CATEGORIES[0];

  els.productGrid.innerHTML = list.map(p => {
    const meta = CATEGORIES.find(c => c.name === p.cat) || fallbackMeta;
    const inCart = state.cart.some(item => item.product.sku === p.sku);
    const safeImg = escapeCssUrl(p.image_src);

    return `
      <article class="catalog-card">
        <div
          data-open-sku="${p.sku}"
          class="catalog-card__media"
          style="background-image: url('${safeImg}');"
        >
          <span class="catalog-card__sku font-mono">${p.sku}</span>
        </div>

        <div class="catalog-card__body">
          <div>
            <span class="cat-badge" data-cat-id="${meta.id}">${meta.label}</span>
          </div>

          <h3 data-open-sku="${p.sku}" class="catalog-card__title">${p.nameEn}</h3>

          ${state.showCn ? `<p class="catalog-card__cn">${p.nameCn}</p>` : ''}

          <div class="catalog-card__footer">
            <div class="catalog-card__dims" title="${p.dims}">
              <span>Size:</span> ${p.dims}
            </div>
            <button
              type="button"
              data-add-sku="${p.sku}"
              class="catalog-card__add ${inCart ? 'is-added' : ''}"
            >
              ${inCart ? '✓ Added' : '+ Inquiry'}
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  document.querySelectorAll('[data-open-sku]').forEach(el => {
    el.addEventListener('click', () => openModal(el.dataset.openSku));
  });
  document.querySelectorAll('[data-add-sku]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      addToCart(btn.dataset.addSku);
    });
  });
}

function openModal(sku) {
  const p = PRODUCTS.find(x => x.sku === sku);
  if (!p) return;
  state.activeProduct = p;
  const meta = CATEGORIES.find(c => c.name === p.cat) || CATEGORIES[0];

  els.modalVisual.style.backgroundImage = `url('${escapeCssUrl(p.image_src)}')`;
  els.modalSkuBadge.textContent = p.sku;
  els.modalCatPill.dataset.catId = meta ? meta.id : 'all';
  els.modalCatPill.textContent = meta ? meta.label : p.cat;
  els.modalNameEn.textContent = p.nameEn;
  els.modalNameCn.textContent = p.nameCn;
  els.modalSku.textContent = p.sku;
  els.modalDims.textContent = p.dims;
  els.modalSubcat.textContent = p.subcat;
  els.modalDescription.textContent = p.description || '—';

  els.productModal.hidden = false;
}

function closeModal() {
  els.productModal.hidden = true;
}

function addToCart(sku) {
  const p = PRODUCTS.find(x => x.sku === sku);
  if (!p) return;
  const existing = state.cart.find(item => item.product.sku === sku);
  if (existing) {
    existing.qty += 1;
    showToast(`Increased quantity for ${p.sku}`);
  } else {
    state.cart.push({ product: p, qty: 1 });
    showToast(`Added ${p.sku} to Inquiry List`);
  }
  updateCartUI();
  renderProducts();
}

function updateQty(sku, delta) {
  const idx = state.cart.findIndex(item => item.product.sku === sku);
  if (idx === -1) return;
  state.cart[idx].qty += delta;
  if (state.cart[idx].qty <= 0) {
    state.cart.splice(idx, 1);
  }
  updateCartUI();
  renderProducts();
}

function updateCartUI() {
  const totalItems = state.cart.reduce((sum, item) => sum + item.qty, 0);
  els.cartBadge.textContent = totalItems;
  els.cartTotalSkus.textContent = state.cart.length;

  if (state.cart.length === 0) {
    els.cartItemsContainer.innerHTML = `
      <div class="drawer-empty">
        <p class="drawer-item__name">Your inquiry list is empty</p>
        <p class="drawer-item__dims">Click "+ Inquiry" on any toy to build a quote request.</p>
      </div>
    `;
    return;
  }

  els.cartItemsContainer.innerHTML = state.cart.map(item => `
    <div class="drawer-item">
      <div class="drawer-item__meta">
        <div class="drawer-item__sku font-mono">${item.product.sku}</div>
        <div class="drawer-item__name">${item.product.nameEn}</div>
        <div class="drawer-item__dims">${item.product.dims}</div>
      </div>
      <div class="drawer-item__controls">
        <button type="button" data-qty-sku="${item.product.sku}" data-delta="-1" class="qty-btn">-</button>
        <span class="qty-value">${item.qty}</span>
        <button type="button" data-qty-sku="${item.product.sku}" data-delta="1" class="qty-btn">+</button>
      </div>
    </div>
  `).join('');

  document.querySelectorAll('[data-qty-sku]').forEach(btn => {
    btn.addEventListener('click', () => {
      updateQty(btn.dataset.qtySku, parseInt(btn.dataset.delta, 10));
    });
  });
}

function openCart() {
  els.cartDrawerOverlay.hidden = false;
  requestAnimationFrame(() => {
    els.cartDrawer.classList.add('is-open');
  });
}

function closeCart() {
  els.cartDrawer.classList.remove('is-open');
  setTimeout(() => {
    if (!els.cartDrawer.classList.contains('is-open')) {
      els.cartDrawerOverlay.hidden = true;
    }
  }, 290);
}

function copyInquiryList() {
  if (state.cart.length === 0) {
    showToast('Your inquiry list is empty!');
    return;
  }
  const lines = [
    'ACOOLTOYS.COM - Product Inquiry List',
    'To: acooltoys@gmail.com',
    '------------------------------------------',
    ...state.cart.map(i => `${i.product.sku} | ${i.product.nameEn} (${i.product.nameCn}) | ${i.product.dims} | Qty: ${i.qty}`),
    '------------------------------------------',
    `Total Unique SKUs: ${state.cart.length}`
  ];
  const text = lines.join('\n');

  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast('Formatted inquiry list copied!');
  } catch (e) {
    showToast('Could not copy automatically.');
  }
  document.body.removeChild(ta);
}

function handleSearch(val) {
  state.search = val;
  if (els.catalogSearch.value !== val) els.catalogSearch.value = val;
  renderProducts();
}

els.catalogSearch.addEventListener('input', e => handleSearch(e.target.value));
els.subcategorySelect.addEventListener('change', e => {
  state.subcategory = e.target.value;
  renderProducts();
});
els.sortSelect.addEventListener('change', e => {
  state.sort = e.target.value;
  renderProducts();
});
els.resetFiltersBtn.addEventListener('click', () => {
  state.category = 'All';
  state.subcategory = 'All';
  state.search = '';
  state.sort = 'default';
  els.catalogSearch.value = '';
  els.sortSelect.value = 'default';
  renderCategoryPills();
  renderSubcategoryOptions();
  renderProducts();
});

els.closeModalBtn.addEventListener('click', closeModal);
els.productModal.addEventListener('click', e => {
  if (e.target === els.productModal) closeModal();
});
els.modalAddBtn.addEventListener('click', () => {
  if (state.activeProduct) addToCart(state.activeProduct.sku);
});

els.openCartBtn.addEventListener('click', openCart);
els.closeCartBtn.addEventListener('click', closeCart);
els.cartDrawerOverlay.addEventListener('click', e => {
  if (e.target === els.cartDrawerOverlay) closeCart();
});
els.copyInquiryBtn.addEventListener('click', copyInquiryList);
els.clearCartBtn.addEventListener('click', () => {
  state.cart = [];
  updateCartUI();
  renderProducts();
  showToast('Inquiry list cleared');
});

async function init() {
  try {
    await loadData();
    renderCategoryPills();
    renderSubcategoryOptions();
    renderProducts();
    updateCartUI();
    console.log('Catalog initialized successfully');
  } catch (error) {
    console.error('Catalog initialization failed:', error);
  }
}

init();
