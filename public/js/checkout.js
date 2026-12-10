document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.VeloraAuth.init({ requireAuth: true });
  if (!user) return;

  await window.VeloraCart.syncWithServer();
  const items = window.VeloraCart.getItems();
  const totals = window.VeloraCart.getTotals();

  const layoutEl = document.getElementById('checkout-layout');
  const emptyEl = document.getElementById('checkout-empty');
  const confirmationEl = document.getElementById('order-confirmation');

  if (items.length === 0) {
    emptyEl.classList.remove('hidden');
    return;
  }

  layoutEl.classList.remove('hidden');

  document.getElementById('co-name').value = user.name || '';
  document.getElementById('co-email').value = user.email || '';

  const checkoutItemsEl = document.getElementById('checkout-items');
  checkoutItemsEl.innerHTML = items
    .map(
      (item) => `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;padding:0.65rem 0;border-bottom:1px solid var(--border);">
        <div style="display:flex;align-items:center;gap:0.75rem;">
          <img
            src="${window.VeloraUI.escapeHtml(window.VeloraUI.safeImageUrl(item.image_url))}"
            alt=""
            style="width:48px;height:40px;object-fit:cover;border-radius:6px;"
            referrerPolicy="no-referrer"
            data-fallback="true"
          />
          <div>
            <div style="font-size:0.9rem;font-weight:600;">${window.VeloraUI.escapeHtml(item.name)}</div>
            <div style="font-size:0.8rem;color:var(--ink-subtle);">Qty: ${item.quantity}</div>
          </div>
        </div>
        <div style="font-weight:600;font-size:0.92rem;" class="tabular-nums">${window.VeloraUI.formatPrice(
          item.price * item.quantity
        )}</div>
      </div>
    `
    )
    .join('');

  window.VeloraUI.attachImageFallbacks(checkoutItemsEl);

  document.getElementById('co-subtotal').textContent = window.VeloraUI.formatPrice(totals.subtotal);
  document.getElementById('co-shipping').textContent =
    totals.shippingFee === 0 ? 'FREE' : window.VeloraUI.formatPrice(totals.shippingFee);
  document.getElementById('co-total').textContent = window.VeloraUI.formatPrice(totals.total);

  const form = document.getElementById('checkout-form');
  const errorBox = document.getElementById('checkout-error');
  const submitBtn = document.getElementById('place-order-btn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.add('hidden');

    const payload = {
      customerName: document.getElementById('co-name').value.trim(),
      phone: document.getElementById('co-phone').value.trim(),
      shippingAddress: document.getElementById('co-address').value.trim(),
      city: document.getElementById('co-city').value.trim(),
      state: document.getElementById('co-state').value.trim(),
      postalCode: document.getElementById('co-postal').value.trim(),
      paymentMethod: 'Cash on Delivery',
      items: items.map((item) => ({ productId: item.id, quantity: item.quantity })),
    };

    if (
      payload.customerName.length < 2 ||
      payload.phone.length < 7 ||
      payload.shippingAddress.length < 5 ||
      payload.city.length < 2 ||
      payload.state.length < 2 ||
      payload.postalCode.length < 3
    ) {
      errorBox.textContent = 'Please complete all delivery address and contact fields.';
      errorBox.classList.remove('hidden');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Placing Order...';

    try {
      const { order } = await window.VeloraAPI.createOrder(payload);
      window.VeloraCart.clear();

      document.getElementById('confirmed-order-id').textContent = order.order_number;
      document.getElementById('confirmed-order-total').textContent = window.VeloraUI.formatPrice(
        order.total_amount
      );
      document.getElementById(
        'confirmed-order-address'
      ).textContent = `${order.shipping_address}, ${order.city}, ${order.state} ${order.postal_code}`;

      layoutEl.classList.add('hidden');
      confirmationEl.classList.remove('hidden');
      window.VeloraUI.showToast('Order placed successfully!', 'success');
    } catch (err) {
      errorBox.textContent = err.message || 'Unable to place order.';
      errorBox.classList.remove('hidden');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Place Order (Cash on Delivery)';
    }
  });
});
