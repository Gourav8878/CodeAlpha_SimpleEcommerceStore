window.VeloraUI = (() => {
  const FALLBACK_IMAGE =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='450' viewBox='0 0 600 450'%3E%3Crect width='600' height='450' fill='%23f0eee9'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2371717a' font-family='sans-serif' font-size='20'%3EVelora Product%3C/text%3E%3C/svg%3E";

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeImageUrl(url) {
    if (typeof url !== 'string') return FALLBACK_IMAGE;
    const trimmed = url.trim();
    if (trimmed.startsWith('/')) return trimmed;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return trimmed;
      }
    } catch {
      return FALLBACK_IMAGE;
    }
    return FALLBACK_IMAGE;
  }

  function formatPrice(amount) {
    return `$${Number(amount || 0).toFixed(2)}`;
  }

  function formatDate(dateString) {
    const normalized = String(dateString || '');
    const date = new Date(normalized.replace(' ', 'T') + (normalized.includes('T') ? '' : 'Z'));
    if (Number.isNaN(date.getTime())) return normalized;
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  function showToast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3200);
  }

  function attachImageFallbacks(root = document) {
    root.querySelectorAll('img[data-fallback]').forEach((img) => {
      img.addEventListener(
        'error',
        () => {
          if (img.src !== FALLBACK_IMAGE) {
            img.src = FALLBACK_IMAGE;
          }
        },
        { once: true }
      );
    });
  }

  function initHeaderShell() {
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const mobileDrawer = document.getElementById('mobile-drawer');
    if (mobileBtn && mobileDrawer) {
      mobileBtn.addEventListener('click', () => {
        mobileDrawer.classList.toggle('open');
      });
    }

    const wireSearchForm = (formId, inputId) => {
      const form = document.getElementById(formId);
      const input = document.getElementById(inputId);
      if (form && input) {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const term = input.value.trim();
          const isHome =
            window.location.pathname === '/' || window.location.pathname.endsWith('/index.html');
          if (isHome && window.VeloraHomeSearch) {
            window.VeloraHomeSearch(term);
          } else {
            window.location.href = term ? `index.html?search=${encodeURIComponent(term)}` : 'index.html';
          }
        });
      }
    };

    wireSearchForm('nav-search-form', 'nav-search-input');
    wireSearchForm('mobile-search-form', 'mobile-search-input');
  }

  return {
    FALLBACK_IMAGE,
    escapeHtml,
    safeImageUrl,
    formatPrice,
    formatDate,
    showToast,
    attachImageFallbacks,
    initHeaderShell,
  };
})();
