let CATEGORIES = [];
let PRODUCTS = [];
let INTELLIGENCES = [];

// --- Load JSON Data ---
async function loadData() {
try {
    const [categoriesRes, productsRes, intelligencesRes] =
    await Promise.all([
        fetch('/data/categories.json'),
        fetch('/data/products.json'),
        fetch('/data/intelligences.json')
    ]);

    // Check for loading errors
    if (!categoriesRes.ok || !productsRes.ok || !intelligencesRes.ok) {
    throw new Error('Failed to load JSON data');
    }

    // Parse JSON
    [CATEGORIES, PRODUCTS, INTELLIGENCES] =
    await Promise.all([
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

// --- State ---
let state = {
    category: 'All',
    subcategory: 'All',
    search: '',
    sort: 'default',
    showCn: true,
    cart: [], // { product, qty }
    activeProduct: null
};

// --- DOM Elements ---
const els = {
    categoryPills: document.getElementById('category-pills'),
    subcategorySelect: document.getElementById('subcategory-select'),
    sortSelect: document.getElementById('sort-select'),
    catalogSearch: document.getElementById('catalog-search'),
    // navSearch: document.getElementById('nav-search'),
    // langToggle: document.getElementById('lang-toggle'),
    productGrid: document.getElementById('product-grid'),
    visibleCount: document.getElementById('visible-count'),
    emptyState: document.getElementById('empty-state'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    // statTotalProducts: document.getElementById('stat-total-products'),
    // intelligenceGrid: document.getElementById('intelligence-grid'),
    // Modal
    productModal: document.getElementById('product-modal'),
    closeModalBtn: document.getElementById('close-modal-btn'),
    modalVisual: document.getElementById('modal-visual'),
    modalSkuBadge: document.getElementById('modal-sku-badge'),
    modalIcon: document.getElementById('modal-icon'),
    modalCatPill: document.getElementById('modal-cat-pill'),
    modalNameEn: document.getElementById('modal-name-en'),
    modalNameCn: document.getElementById('modal-name-cn'),
    modalSku: document.getElementById('modal-sku'),
    modalDims: document.getElementById('modal-dims'),
    modalSubcat: document.getElementById('modal-subcat'),
    modalAddBtn: document.getElementById('modal-add-btn'),
    modalDescription: document.getElementById('modal-description'),
    // Cart
    openCartBtn: document.getElementById('open-cart-btn'),
    // heroOpenCart: document.getElementById('hero-open-cart'),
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

// --- Toast Helper ---
let toastTimer;
function showToast(msg) {
    els.toastMsg.textContent = msg;
    els.toast.classList.remove('hidden');
    els.toast.classList.add('flex');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
    els.toast.classList.add('hidden');
    els.toast.classList.remove('flex');
    }, 2600);
}

// --- Render Category Pills ---
function renderCategoryPills() {
    els.categoryPills.innerHTML = CATEGORIES.map(cat => {
        const isActive = state.category === cat.name;
        const count = cat.id === 'all'
        ? PRODUCTS.length
        : PRODUCTS.filter(p => p.cat === cat.name).length;

        return `
        <button
            data-cat="${cat.name}"
            class="cat-pill shrink-0 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 border ${
            isActive
                ? `${cat.color}  border-transparent shadow-md`
                : 'bg-cream text-slate-deep/80 border-wood/20 hover:bg-wood-light/60'
            }"
        >
            <span>${cat.label}</span>
            <span class="px-1.5 py-0.5 rounded-md text-[10px] font-bold ${isActive ? 'bg-white/25' : 'bg-white'}">${count}</span>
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

// --- Render Subcategory Dropdown ---
function renderSubcategoryOptions() {
    const filtered = state.category === 'All'
    ? PRODUCTS
    : PRODUCTS.filter(p => p.cat === state.category);
    const subcats = [...new Set(filtered.map(p => p.subcat))];
    els.subcategorySelect.innerHTML = `<option value="All">All Subcategories (${subcats.length})</option>` +
    subcats.map(s => `<option value="${s}" ${state.subcategory === s ? 'selected' : ''}>${s}</option>`).join('');
}

// --- Filter & Sort Products ---
function getFilteredProducts() {
    const q = state.search.trim().toLowerCase();
    console.log(state.category);
    let list = PRODUCTS.filter(p => {
    if (state.category !== 'All' && p.cat !== state.category) return false; //if filtered by cat, filter out all non matching
    if (state.subcategory !== 'All' && p.subcat !== state.subcategory) return false; //if filter by subcat, filter out all non matching
    if (q) { //if search, find exact include matches no case in sku, name, or subcat
        return (
        p.sku.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.nameCn.toLowerCase().includes(q) ||
        p.subcat.toLowerCase().includes(q)
        );
    }
    return true;
    });

    if (state.sort === 'sku-asc') { //can sort by sku or name
    list.sort((a, b) => a.sku.localeCompare(b.sku));
    } else if (state.sort === 'name-asc') {
    list.sort((a, b) => a.nameEn.localeCompare(b.nameEn));
    }
    return list;
}

// --- Render Products Grid ---
function renderProducts() {
    const list = getFilteredProducts();
    els.visibleCount.textContent = list.length;

    if (list.length === 0) {
    els.productGrid.innerHTML = '';
    els.emptyState.classList.remove('hidden');
    return;
    }
    els.emptyState.classList.add('hidden');

    const fallbackMeta = CATEGORIES.find(c => c.name === 'All') || CATEGORIES[0];

    els.productGrid.innerHTML = list.map(p => { //for each product
    const meta = CATEGORIES.find(c => c.name === p.cat) || fallbackMeta;
    const inCart = state.cart.some(item => item.product.sku === p.sku);
    return `
        <article class="group bg-white rounded-3xl border border-wood/20 shadow-xs hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 overflow-hidden flex flex-col">
        <!-- Visual Header -->
        <div data-open-sku="${p.sku}" class="cursor-pointer relative h-56 bg-[url('${p.image_src}')] bg-contain bg-center bg-no-repeat flex items-center justify-center p-4 overflow-hidden" >
            <div class="absolute inset-0 opacity-10 wood-pattern"></div>
            <span class="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-deep/90 text-white font-mono text-[11px] font-bold shadow-sm">
            ${p.sku}
            </span>
        </div>

        <!-- Body -->
        <div class="p-4 sm:p-5 flex-1 flex flex-col">
            <div class="mb-2">
            <span class="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${meta.badge}">
                ${meta.label}
            </span>
            </div>

            <h3 data-open-sku="${p.sku}" class="cursor-pointer font-display font-bold text-slate-deep text-base leading-snug group-hover:text-toy-coral transition-colors">
            ${p.nameEn}
            </h3>

            ${state.showCn ? `<p class="text-xs text-slate-deep/60 mt-1">${p.nameCn}</p>` : ''}

            <div class="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-wood/15">
            <div class="text-[11px] text-slate-deep/70 font-medium truncate" title="${p.dims}">
                <span class="text-slate-deep/40">Size:</span> ${p.dims}
            </div>
            <button
                data-add-sku="${p.sku}"
                class="shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                inCart
                    ? 'bg-toy-teal text-white'
                    : 'bg-cream text-slate-deep hover:bg-slate-deep hover:text-white border border-wood/25'
                }"
            >
                ${inCart ? '✓ Added' : '+ Inquiry'}
            </button>
            </div>
        </div>
        </article>
    `;
    }).join('');

    // Attach listeners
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

// --- Modal Logic ---
function openModal(sku) {
    const p = PRODUCTS.find(x => x.sku === sku);
    if (!p) return;
    state.activeProduct = p;
    const meta = CATEGORIES.find(c => c.name === p.cat);

    els.modalVisual.className = `h-44 flex items-center justify-center relative h-56 bg-[url('${p.image_src}')] bg-contain bg-center bg-no-repeat`;
    els.modalSkuBadge.textContent = p.sku;
    els.modalCatPill.className = `inline-block px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider mb-2 ${meta.badge}`;
    els.modalCatPill.textContent = meta.label;
    els.modalNameEn.textContent = p.nameEn;
    els.modalNameCn.textContent = p.nameCn;
    els.modalSku.textContent = p.sku;
    els.modalDims.textContent = p.dims;
    els.modalSubcat.textContent = p.subcat;
    els.modalDescription.textContent = p.description;

    els.productModal.classList.remove('hidden');
    els.productModal.classList.add('flex');
}

function closeModal() {
    els.productModal.classList.add('hidden');
    els.productModal.classList.remove('flex');
}

// --- Inquiry Cart Logic ---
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
        <div class="text-center py-12 text-slate-deep/50">
        <svg class="w-12 h-12 mx-auto mb-3 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
        <p class="font-semibold text-sm">Your inquiry list is empty</p>
        <p class="text-xs mt-1">Click "+ Inquiry" on any toy to build a quote request.</p>
        </div>
    `;
    return;
    }

    els.cartItemsContainer.innerHTML = state.cart.map(item => `
    <div class="bg-white rounded-2xl p-3.5 border border-wood/20 shadow-xs flex items-center justify-between gap-3">
        <div class="min-w-0">
        <div class="font-mono text-xs font-bold text-toy-coral">${item.product.sku}</div>
        <div class="font-semibold text-sm text-slate-deep truncate">${item.product.nameEn}</div>
        <div class="text-[11px] text-slate-deep/55">${item.product.dims}</div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
        <button data-qty-sku="${item.product.sku}" data-delta="-1" class="w-7 h-7 rounded-lg bg-cream hover:bg-wood-light text-slate-deep font-bold text-sm flex items-center justify-center">-</button>
        <span class="w-7 text-center text-sm font-bold">${item.qty}</span>
        <button data-qty-sku="${item.product.sku}" data-delta="1" class="w-7 h-7 rounded-lg bg-cream hover:bg-wood-light text-slate-deep font-bold text-sm flex items-center justify-center">+</button>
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
    els.cartDrawerOverlay.classList.remove('hidden');
    setTimeout(() => {
    els.cartDrawer.classList.remove('translate-x-full');
    }, 10);
}

function closeCart() {
    els.cartDrawer.classList.add('translate-x-full');
    setTimeout(() => {
    els.cartDrawerOverlay.classList.add('hidden');
    }, 280);
}

function copyInquiryList() {
    if (state.cart.length === 0) {
    showToast('Your inquiry list is empty!');
    return;
    }
    const lines = [
    'ACOOLTOYS.COM - 2026 Product Inquiry List',
    'To: info@zjxinyun.com',
    '------------------------------------------',
    ...state.cart.map(i => `${i.product.sku} | ${i.product.nameEn} (${i.product.nameCn}) | ${i.product.dims} | Qty: ${i.qty}`),
    '------------------------------------------',
    `Total Unique SKUs: ${state.cart.length}`
    ];
    const text = lines.join('\n');

    // Fallback copy using execCommand for iframe compatibility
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

// --- Render 8 Multiple Intelligences ---
// function renderIntelligences() {
//     els.intelligenceGrid.innerHTML = INTELLIGENCES.map((intel, i) => `
//     <button data-intel-idx="${i}" class="intel-card text-left p-5 rounded-2xl border-l-4 ${intel.color} border border-wood/15 hover:shadow-md transition-all">
//         <div class="flex items-center justify-between gap-2">
//         <h3 class="font-display font-bold text-slate-deep text-sm sm:text-base">${intel.title}</h3>
//         <span class="text-xs font-semibold text-slate-deep/50">${intel.cn}</span>
//         </div>
//         <p class="intel-desc text-xs text-slate-deep/75 leading-relaxed mt-2.5 hidden">${intel.desc}</p>
//         <div class="intel-hint text-[11px] font-semibold text-wood-dark mt-2">Click to expand →</div>
//     </button>
//     `).join('');

//     document.querySelectorAll('.intel-card').forEach(card => {
//     card.addEventListener('click', () => {
//         const desc = card.querySelector('.intel-desc');
//         const hint = card.querySelector('.intel-hint');
//         const isHidden = desc.classList.contains('hidden');
//         desc.classList.toggle('hidden');
//         hint.textContent = isHidden ? 'Click to collapse ↑' : 'Click to expand →';
//     });
//     });
// }

// --- Sync Search Inputs ---
function handleSearch(val) {
    state.search = val;
    if (els.catalogSearch.value !== val) els.catalogSearch.value = val;
    // if (els.navSearch.value !== val) els.navSearch.value = val;
    renderProducts();
}

// --- Event Listeners ---
els.catalogSearch.addEventListener('input', e => handleSearch(e.target.value));
// els.navSearch.addEventListener('input', e => handleSearch(e.target.value));
els.subcategorySelect.addEventListener('change', e => {
    state.subcategory = e.target.value;
    renderProducts();
});
els.sortSelect.addEventListener('change', e => {
    state.sort = e.target.value;
    renderProducts();
});
// els.langToggle.addEventListener('click', () => {
//     state.showCn = !state.showCn;
//     els.langToggle.textContent = state.showCn ? 'EN+CN' : 'EN';
//     renderProducts();
// });
els.resetFiltersBtn.addEventListener('click', () => {
    state.category = 'All';
    state.subcategory = 'All';
    state.search = '';
    state.sort = 'default';
    els.catalogSearch.value = '';
    // els.navSearch.value = '';
    els.sortSelect.value = 'default';
    renderCategoryPills();
    renderSubcategoryOptions();
    renderProducts();
});

// Modal
els.closeModalBtn.addEventListener('click', closeModal);
els.productModal.addEventListener('click', e => {
    if (e.target === els.productModal) closeModal();
});
els.modalAddBtn.addEventListener('click', () => {
    if (state.activeProduct) addToCart(state.activeProduct.sku);
});

// Cart Drawer
els.openCartBtn.addEventListener('click', openCart);
// els.heroOpenCart.addEventListener('click', openCart);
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

// --- Init ---
async function init() {
    try {
        // Load JSON files first
        await loadData();

        // Initialize website
        // els.statTotalProducts.textContent = PRODUCTS.length;

        renderCategoryPills();
        renderSubcategoryOptions();
        renderProducts();
        // renderIntelligences();
        updateCartUI();

        console.log('Catalog initialized successfully');

    } catch (error) {
        console.error('Catalog initialization failed:', error);
    }
}

// Start application
init();