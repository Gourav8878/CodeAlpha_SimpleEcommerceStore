window.VeloraCart = (() => {
  const STORAGE_KEY = 'velora_cart_v1';
  const FREE_SHIPPING_THRESHOLD = 100;
  const STANDARD_SHIPPING = 8;

  function getItems() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveItems(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    updateCartBadge();
  }

  function getTotalCount() {
    return getItems().reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  }

  function getTotals() {
    const items = getItems();
    const subtotal = Number(
      items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0).toFixed(2)
    );
    const shippingFee = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING;
    const total = Number((subtotal + shippingFee).toFixed(2));
    return { subtotal, shippingFee, total, freeShippingThreshold: FREE_SHIPPING_THRESHOLD };
  }

  function addItem(product, quantity = 1) {
    const qty = Math.max(1, Number(quantity) || 1);
    const items = getItems();
    const existing = items.find((i) => i.id === product.id);
    const maxStock = Number(product.stock || 0);

    if (maxStock <= 0) {
      window.VeloraUI.showToast('This product is currently out of stock.', 'error');
      return false;
    }

    if (existing) {
      const nextQty = Math.min(maxStock, existing.quantity + qty);
      if (nextQty === existing.quantity) {
        window.VeloraUI.showToast(`Maximum available stock (${maxStock}) already in cart.`, 'error');
        return false;
      }
      existing.quantity = nextQty;
      existing.price = Number(product.price);
      existing.stock = maxStock;
    } else {
      items.push({
        id: product.id,
        name: product.name,
        price: Number(product.price),
        image_url: product.image_url,
        category: product.category,
        stock: maxStock,
        quantity: Math.min(maxStock, qty),
      });
    }

    saveItems(items);
    window.VeloraUI.showToast(`Added "${product.name}" to cart.`, 'success');
    return true;
  }

  function updateQuantity(productId, nextQuantity) {
    const items = getItems();
    const index = items.findIndex((i) => i.id === Number(productId));
    if (index === -1) return;

    if (nextQuantity <= 0) {
      items.splice(index, 1);
    } else {
      const maxStock = Number(items[index].stock || 99);
      items[index].quantity = Math.min(maxStock, Number(nextQuantity));
    }
    saveItems(items);
  }

  function removeItem(productId) {
    const items = getItems().filter((i) => i.id !== Number(productId));
    saveItems(items);
  }

  function clear() {
    saveItems([]);
  }

  async function syncWithServer() {
    const items = getItems();
    if (items.length === 0) return [];
    try {
      const { products } = await window.VeloraAPI.getProducts();
      const map = new Map(products.map((p) => [p.id, p]));
      const synced = items
        .map((item) => {
          const fresh = map.get(item.id);
          if (!fresh || fresh.stock <= 0) return null;
          return {
            ...item,
            name: fresh.name,
            price: Number(fresh.price),
            image_url: fresh.image_url,
            category: fresh.category,
            stock: fresh.stock,
            quantity: Math.min(item.quantity, fresh.stock),
          };
        })
        .filter(Boolean);
      saveItems(synced);
      return synced;
    } catch {
      return items;
    }
  }

  function updateCartBadge() {
    const count = getTotalCount();
    document.querySelectorAll('.cart-count-value').forEach((el) => {
      el.textContent = String(count);
    });
  }

  return {
    getItems,
    getTotalCount,
    getTotals,
    addItem,
    updateQuantity,
    removeItem,
    clear,
    syncWithServer,
    updateCartBadge,
  };
})();
