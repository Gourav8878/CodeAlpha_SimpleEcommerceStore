document.addEventListener('DOMContentLoaded', async () => {
  await window.VeloraAuth.init();

  const params = new URLSearchParams(window.location.search);
  const productId = params.get('id');

  const loadingEl = document.getElementById('product-loading');
  const errorEl = document.getElementById('product-error');
  const detailEl = document.getElementById('product-detail');
  const relatedSectionEl = document.getElementById('related-section');
  const relatedGridEl = document.getElementById('related-grid');

  if (!productId) {
    loadingEl.classList.add('hidden');
    errorEl.classList.remove('hidden');
    return;
  }

  try {
    const { product, relatedProducts } = await window.VeloraAPI.getProduct(productId);
    document.title = `${product.name} — Velora Store`;

    document.getElementById('pd-breadcrumb-name').textContent = product.name;
    const imgEl = document.getElementById('pd-image');
    imgEl.src = window.VeloraUI.safeImageUrl(product.image_url);
    imgEl.alt = product.name;
    window.VeloraUI.attachImageFallbacks(detailEl);

    document.getElementById('pd-category').textContent = product.category;
    document.getElementById('pd-title').textContent = product.name;
    document.getElementById('pd-price').textContent = window.VeloraUI.formatPrice(product.price);
    document.getElementById('pd-description').textContent = product.description;

    const availabilityEl = document.getElementById('pd-stock-text');
    const qtyInput = document.getElementById('qty-input');
    const qtyMinus = document.getElementById('qty-minus');
    const qtyPlus = document.getElementById('qty-plus');
    const addBtn = document.getElementById('add-to-cart-btn');
    const buyNowBtn = document.getElementById('buy-now-btn');

    if (product.stock === 0) {
      availabilityEl.textContent = 'Out of stock';
      availabilityEl.className = 'detail-availability stock-text-out';
      qtyInput.value = '0';
      qtyInput.disabled = true;
      qtyMinus.disabled = true;
      qtyPlus.disabled = true;
      addBtn.disabled = true;
      buyNowBtn.disabled = true;
    } else if (product.stock <= 5) {
      availabilityEl.textContent = `Low stock · ${product.stock} left`;
      availabilityEl.className = 'detail-availability stock-text-low';
    } else {
      availabilityEl.textContent = `In stock · ${product.stock} available`;
      availabilityEl.className = 'detail-availability';
    }

    qtyInput.max = String(product.stock);

    qtyMinus.addEventListener('click', () => {
      const current = Number(qtyInput.value) || 1;
      qtyInput.value = String(Math.max(1, current - 1));
    });

    qtyPlus.addEventListener('click', () => {
      const current = Number(qtyInput.value) || 1;
      qtyInput.value = String(Math.min(product.stock, current + 1));
    });

    qtyInput.addEventListener('change', () => {
      const val = Number(qtyInput.value) || 1;
      qtyInput.value = String(Math.min(product.stock, Math.max(1, val)));
    });

    addBtn.addEventListener('click', () => {
      const qty = Number(qtyInput.value) || 1;
      window.VeloraCart.addItem(product, qty);
    });

    buyNowBtn.addEventListener('click', () => {
      const qty = Number(qtyInput.value) || 1;
      if (window.VeloraCart.addItem(product, qty)) {
        window.location.href = 'cart.html';
      }
    });

    if (relatedProducts && relatedProducts.length > 0) {
      relatedGridEl.innerHTML = relatedProducts
        .map(
          (item) => `
          <article class="product-card">
            <a href="product.html?id=${item.id}" class="product-image-wrap">
              <img
                src="${window.VeloraUI.escapeHtml(window.VeloraUI.safeImageUrl(item.image_url))}"
                alt="${window.VeloraUI.escapeHtml(item.name)}"
                referrerPolicy="no-referrer"
                data-fallback="true"
              />
            </a>
            <div class="product-body">
              <div class="product-meta-line">${window.VeloraUI.escapeHtml(item.category)}</div>
              <h3 class="product-title">
                <a href="product.html?id=${item.id}">${window.VeloraUI.escapeHtml(item.name)}</a>
              </h3>
              <div class="product-footer">
                <span class="product-price tabular-nums">${window.VeloraUI.formatPrice(item.price)}</span>
                <a href="product.html?id=${item.id}" class="btn btn-outline btn-sm">View</a>
              </div>
            </div>
          </article>
        `
        )
        .join('');
      window.VeloraUI.attachImageFallbacks(relatedGridEl);
      relatedSectionEl.classList.remove('hidden');
    }

    loadingEl.classList.add('hidden');
    detailEl.classList.remove('hidden');
  } catch {
    loadingEl.classList.add('hidden');
    errorEl.classList.remove('hidden');
  }
});
