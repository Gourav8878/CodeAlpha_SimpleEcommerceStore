window.VeloraAPI = (() => {
  async function request(url, options = {}) {
    const config = {
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(options.headers || {}),
      },
      ...options,
    };

    const response = await fetch(url, config);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(data.error || 'Request failed');
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  }

  return {
    getProducts(params = {}) {
      const query = new URLSearchParams();
      if (params.search) query.set('search', params.search);
      if (params.category && params.category !== 'All') query.set('category', params.category);
      if (params.sort) query.set('sort', params.sort);
      const qs = query.toString();
      return request(`/api/products${qs ? `?${qs}` : ''}`);
    },
    getProduct(id) {
      return request(`/api/products/${encodeURIComponent(id)}`);
    },
    register(payload) {
      return request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) });
    },
    login(payload) {
      return request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) });
    },
    logout() {
      return request('/api/auth/logout', { method: 'POST' });
    },
    getCurrentUser() {
      return request('/api/auth/me');
    },
    createOrder(payload) {
      return request('/api/orders', { method: 'POST', body: JSON.stringify(payload) });
    },
    getOrders() {
      return request('/api/orders');
    },
  };
})();
