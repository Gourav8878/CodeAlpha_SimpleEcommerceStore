document.addEventListener('DOMContentLoaded', async () => {
  await window.VeloraAuth.init();

  const loadingEl = document.getElementById('cart-loading');
  const emptyEl = document.getElementById('cart-empty');
  const layoutEl = document.getElementById('cart-layout');
  const itemsListEl = document.getElementById('cart-items-list');
  const subtotalEl = document.getElementById('summary-subtotal');
  const shippingEl = document.getElementById('summary-shipping');
  const totalEl = document.getElementById('summary-total');
  const shippingBannerEl = document.getElementById('free-shipping-banner');
  const clearCartBtn = document.getElementById('clear-cart-btn');

  function render() {
    const items = window.VeloraCart.getItems();
    const totals = window.VeloraCart.getTotals();

    loadingEl.classList.add('hidden');

    if (items.length === 0) {
      layoutEl.classList.add('hidden');
      emptyEl.classList.remove('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    layoutEl.classList.remove('hidden');

    if (totals.subtotal >= totals.freeShippingThreshold) {
      shippingBannerEl.textContent = 'You unlocked free standard shipping.';
    } else {
      const remaining = totals.freeShippingThreshold - totals.subtotal;
      shippingBannerEl.textContent = `Add ${window.VeloraUI.formatPrice(remaining)} more for free shipping.`;
    }

    subtotalEl.textContent = window.VeloraUI.formatPrice(totals.subtotal);
    shippingEl.textContent =
      totals.shippingFee === 0 ? 'FREE' : window.VeloraUI.formatPrice(totals.shippingFee);
    totalEl.textContent = window.VeloraUI.formatPrice(totals.total);

    itemsListEl.innerHTML = items
      .map(
        (item) => `
        <div class="cart-item-row">
          <img
            src="${window.VeloraUI.escapeHtml(window.VeloraUI.safeImageUrl(item.image_url))}"
            alt="${window.VeloraUI.escapeHtml(item.name)}"
            class="cart-thumb"
            referrerPolicy="no-referrer"
            data-fallback="true"
          />
          <div>
            <div style="font-size:0.78rem;color:var(--ink-subtle);">${window.VeloraUI.escapeHtml(
              item.category
            )}</div>
            <a href="product.html?id=${item.id}" style="font-weight:600;display:block;margin:2px 0;">
              ${window.VeloraUI.escapeHtml(item.name)}
            </a>
            <div style="font-size:0.88rem;color:var(--ink-muted);" class="tabular-nums">
              ${window.VeloraUI.formatPrice(item.price)} each
            </div>
          </div>
          <div class="cart-item-actions" style="display:flex;align-items:center;gap:0.85rem;">
            <div class="qty-stepper">
              <button type="button" class="js-qty-dec" data-id="${item.id}" aria-label="Decrease quantity">-</button>
              <input type="text" readonly value="${item.quantity}" aria-label="Quantity" />
              <button type="button" class="js-qty-inc" data-id="${item.id}" aria-label="Increase quantity">+</button>
            </div>
            <div style="min-width:74px;text-align:right;font-weight:700;" class="tabular-nums">
              ${window.VeloraUI.formatPrice(item.price * item.quantity)}
            </div>
            <button type="button" class="btn btn-danger-ghost btn-sm js-remove-item" data-id="${
              item.id
            }">Remove</button>
          </div>
        </div>
      `
      )
      .join('');

    window.VeloraUI.attachImageFallbacks(itemsListEl);

    itemsListEl.querySelectorAll('.js-qty-dec').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        const current = window.VeloraCart.getItems().find((i) => i.id === id);
        if (current) {
          window.VeloraCart.updateQuantity(id, current.quantity - 1);
          render();
        }
      });
    });

    itemsListEl.querySelectorAll('.js-qty-inc').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        const current = window.VeloraCart.getItems().find((i) => i.id === id);
        if (current) {
          if (current.quantity >= current.stock) {
            window.VeloraUI.showToast(`Only ${current.stock} available in stock.`, 'error');
            return;
          }
          window.VeloraCart.updateQuantity(id, current.quantity + 1);
          render();
        }
      });
    });

    itemsListEl.querySelectorAll('.js-remove-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.VeloraCart.removeItem(btn.dataset.id);
        window.VeloraUI.showToast('Item removed from cart.', 'success');
        render();
      });
    });
  }

  clearCartBtn.addEventListener('click', () => {
    window.VeloraCart.clear();
    render();
  });

  await window.VeloraCart.syncWithServer();
  render();
});
