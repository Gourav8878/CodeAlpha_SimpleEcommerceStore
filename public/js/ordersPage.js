document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.VeloraAuth.init({ requireAuth: true });
  if (!user) return;

  const loadingEl = document.getElementById('orders-loading');
  const emptyEl = document.getElementById('orders-empty');
  const errorEl = document.getElementById('orders-error');
  const listEl = document.getElementById('orders-list');

  function getStatusClass(status) {
    if (status === 'Delivered') return 'order-status-delivered';
    if (status === 'Processing') return 'order-status-processing';
    return 'order-status-pending';
  }

  try {
    const { orders } = await window.VeloraAPI.getOrders();
    loadingEl.classList.add('hidden');

    if (!orders || orders.length === 0) {
      emptyEl.classList.remove('hidden');
      return;
    }

    listEl.innerHTML = orders
      .map(
        (order) => `
        <article class="order-card">
          <div class="order-card-header">
            <div class="order-meta-group">
              <div>
                <span>Order ID</span>
                <strong>${window.VeloraUI.escapeHtml(order.order_number)}</strong>
              </div>
              <div>
                <span>Placed On</span>
                <strong>${window.VeloraUI.formatDate(order.created_at)}</strong>
              </div>
              <div>
                <span>Payment</span>
                <strong>${window.VeloraUI.escapeHtml(order.payment_method)}</strong>
              </div>
              <div>
                <span>Total</span>
                <strong>${window.VeloraUI.formatPrice(order.total_amount)}</strong>
              </div>
            </div>
            <span class="order-status-label ${getStatusClass(order.status)}">
              ${window.VeloraUI.escapeHtml(order.status)}
            </span>
          </div>
          <div class="order-card-body">
            <div style="font-size:0.88rem;color:var(--ink-subtle);margin-bottom:0.85rem;">
              <strong>Deliver to:</strong> ${window.VeloraUI.escapeHtml(
                order.customer_name
              )} &mdash; ${window.VeloraUI.escapeHtml(order.shipping_address)}, ${window.VeloraUI.escapeHtml(
          order.city
        )}, ${window.VeloraUI.escapeHtml(order.state)} ${window.VeloraUI.escapeHtml(order.postal_code)}
            </div>
            <div>
              ${order.items
                .map(
                  (item) => `
                <div class="order-item-line">
                  <div style="display:flex;align-items:center;gap:0.85rem;">
                    <img
                      src="${window.VeloraUI.escapeHtml(window.VeloraUI.safeImageUrl(item.product_image))}"
                      alt="${window.VeloraUI.escapeHtml(item.product_name)}"
                      style="width:56px;height:44px;object-fit:cover;border-radius:6px;"
                      referrerPolicy="no-referrer"
                      data-fallback="true"
                    />
                    <div>
                      <a href="product.html?id=${item.product_id}" style="font-weight:600;">
                        ${window.VeloraUI.escapeHtml(item.product_name)}
                      </a>
                      <div style="font-size:0.82rem;color:var(--ink-subtle);">
                        Qty: ${item.quantity} &times; ${window.VeloraUI.formatPrice(item.unit_price)}
                      </div>
                    </div>
                  </div>
                  <div style="font-weight:700;">${window.VeloraUI.formatPrice(item.line_total)}</div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        </article>
      `
      )
      .join('');

    window.VeloraUI.attachImageFallbacks(listEl);
    listEl.classList.remove('hidden');
  } catch (err) {
    loadingEl.classList.add('hidden');
    errorEl.textContent = err.message || 'Failed to load orders.';
    errorEl.classList.remove('hidden');
  }
});
