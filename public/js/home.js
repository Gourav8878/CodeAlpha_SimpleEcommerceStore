document.addEventListener('DOMContentLoaded', async () => {
  await window.VeloraAuth.init();

  const urlParams = new URLSearchParams(window.location.search);
  const state = {
    search: urlParams.get('search') || '',
    category: urlParams.get('category') || 'All',
    sort: 'featured',
    products: [],
    categories: [],
  };

  const navSearchInput = document.getElementById('nav-search-input');
  const mobileSearchInput = document.getElementById('mobile-search-input');
  const categoryFiltersEl = document.getElementById('category-filters');
  const sortSelectEl = document.getElementById('sort-select');
  const productsGridEl = document.getElementById('products-grid');
  const emptyStateEl = document.getElementById('empty-products');
  const resultsMetaEl = document.getElementById('results-meta');
  const resetFiltersBtn = document.getElementById('reset-filters-btn');

  if (navSearchInput && state.search) navSearchInput.value = state.search;
  if (mobileSearchInput && state.search) mobileSearchInput.value = state.search;

  window.VeloraHomeSearch = (term) => {
    state.search = term;
    if (navSearchInput) navSearchInput.value = term;
    if (mobileSearchInput) mobileSearchInput.value = term;
    loadProducts();
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  function renderSkeletons() {
    productsGridEl.innerHTML = Array.from({ length: 6 })
      .map(
        () => `
      <div class="skeleton-card">
        <div class="skeleton-box" style="aspect-ratio:4/3;"></div>
        <div style="padding:1.25rem;">
          <div class="skeleton-box" style="height:12px;width:35%;border-radius:4px;margin-bottom:10px;"></div>
          <div class="skeleton-box" style="height:18px;width:82%;border-radius:4px;margin-bottom:16px;"></div>
          <div class="skeleton-box" style="height:36px;width:100%;border-radius:6px;"></div>
        </div>
      </div>`
      )
      .join('');
  }

  function renderCategories() {
    const allCats = ['All', ...state.categories];
    categoryFiltersEl.innerHTML = allCats
      .map(
        (cat) => `
        <button
          type="button"
          class="tab-btn ${state.category === cat ? 'active' : ''}"
          data-category="${window.VeloraUI.escapeHtml(cat)}"
        >
          ${window.VeloraUI.escapeHtml(cat)}
        </button>
      `
      )
      .join('');

    categoryFiltersEl.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.category = btn.dataset.category;
        renderCategories();
        loadProducts();
      });
    });
  }

  function renderProducts() {
    if (state.products.length === 0) {
      productsGridEl.innerHTML = '';
      emptyStateEl.classList.remove('hidden');
      resultsMetaEl.textContent = '0 products';
      return;
    }

    emptyStateEl.classList.add('hidden');
    const filterInfo = state.search ? ` for "${state.search}"` : '';
    resultsMetaEl.textContent = `${state.products.length} product${
      state.products.length === 1 ? '' : 's'
    }${filterInfo}`;

    productsGridEl.innerHTML = state.products
      .map((product) => {
        const stockLabel =
          product.stock === 0
            ? 'Out of stock'
            : product.stock <= 5
            ? `Only ${product.stock} left`
            : 'In stock';
        const stockClass =
          product.stock === 0 ? 'stock-text-out' : product.stock <= 5 ? 'stock-text-low' : '';

        return `
          <article class="product-card">
            <a href="product.html?id=${product.id}" class="product-image-wrap">
              <img
                src="${window.VeloraUI.escapeHtml(window.VeloraUI.safeImageUrl(product.image_url))}"
                alt="${window.VeloraUI.escapeHtml(product.name)}"
                loading="lazy"
                referrerPolicy="no-referrer"
                data-fallback="true"
              />
            </a>
            <div class="product-body">
              <div class="product-meta-line">
                <span>${window.VeloraUI.escapeHtml(product.category)}</span>
                <span aria-hidden="true"> &middot; </span>
                <span class="${stockClass}">${stockLabel}</span>
              </div>
              <h3 class="product-title">
                <a href="product.html?id=${product.id}">${window.VeloraUI.escapeHtml(product.name)}</a>
              </h3>
              <div class="product-footer">
                <span class="product-price tabular-nums">${window.VeloraUI.formatPrice(product.price)}</span>
                <button
                  type="button"
                  class="btn btn-dark btn-sm js-quick-add"
                  data-id="${product.id}"
                  ${product.stock === 0 ? 'disabled' : ''}
                >
                  ${product.stock === 0 ? 'Sold Out' : 'Add to Cart'}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    window.VeloraUI.attachImageFallbacks(productsGridEl);

    productsGridEl.querySelectorAll('.js-quick-add').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        const product = state.products.find((p) => p.id === id);
        if (product) {
          window.VeloraCart.addItem(product, 1);
        }
      });
    });
  }

  async function loadProducts() {
    renderSkeletons();
    try {
      const data = await window.VeloraAPI.getProducts({
        search: state.search,
        category: state.category,
        sort: state.sort,
      });
      state.products = data.products;
      if (state.categories.length === 0) {
        state.categories = data.categories;
        renderCategories();
      }
      renderProducts();
    } catch (err) {
      productsGridEl.innerHTML = `<div class="alert alert-error" style="grid-column:1/-1;">${window.VeloraUI.escapeHtml(
        err.message
      )}</div>`;
    }
  }

  sortSelectEl.addEventListener('change', () => {
    state.sort = sortSelectEl.value;
    loadProducts();
  });

  resetFiltersBtn?.addEventListener('click', () => {
    state.search = '';
    state.category = 'All';
    state.sort = 'featured';
    if (navSearchInput) navSearchInput.value = '';
    if (mobileSearchInput) mobileSearchInput.value = '';
    sortSelectEl.value = 'featured';
    renderCategories();
    loadProducts();
  });

  loadProducts();
});
