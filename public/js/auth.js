window.VeloraAuth = (() => {
  let currentUser = null;

  async function fetchCurrentUser() {
    try {
      const data = await window.VeloraAPI.getCurrentUser();
      currentUser = data.user;
      return currentUser;
    } catch {
      currentUser = null;
      return null;
    }
  }

  function renderAuthNav(user) {
    const desktopContainers = document.querySelectorAll('.auth-nav-slot');
    const mobileContainers = document.querySelectorAll('.mobile-auth-slot');

    desktopContainers.forEach((container) => {
      if (user) {
        const firstName = window.VeloraUI.escapeHtml(user.name.split(' ')[0]);
        container.innerHTML = `
          <a href="orders.html" class="nav-link">Orders</a>
          <span class="user-greeting">${firstName}</span>
          <button type="button" class="btn btn-ghost btn-sm js-logout-btn">Logout</button>
        `;
      } else {
        container.innerHTML = `
          <a href="login.html" class="nav-link">Login</a>
          <a href="register.html" class="nav-link">Register</a>
        `;
      }
    });

    mobileContainers.forEach((container) => {
      if (user) {
        container.innerHTML = `
          <div style="display:grid;gap:0.65rem;">
            <div class="user-greeting">Signed in as ${window.VeloraUI.escapeHtml(user.name)}</div>
            <a href="orders.html" class="nav-link">Order History</a>
            <button type="button" class="btn btn-outline btn-sm js-logout-btn">Logout</button>
          </div>
        `;
      } else {
        container.innerHTML = `
          <div style="display:flex;gap:0.65rem;">
            <a href="login.html" class="btn btn-outline btn-sm" style="flex:1;">Login</a>
            <a href="register.html" class="btn btn-dark btn-sm" style="flex:1;">Register</a>
          </div>
        `;
      }
    });

    document.querySelectorAll('.js-logout-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await window.VeloraAPI.logout();
          currentUser = null;
          window.VeloraUI.showToast('You have been logged out.', 'success');
          const protectedPaths = ['checkout.html', 'orders.html'];
          const isProtected = protectedPaths.some((p) => window.location.pathname.endsWith(p));
          if (isProtected) {
            window.location.href = 'index.html';
          } else {
            renderAuthNav(null);
          }
        } catch {
          window.VeloraUI.showToast('Failed to log out.', 'error');
        }
      });
    });
  }

  async function init({ requireAuth = false } = {}) {
    window.VeloraUI.initHeaderShell();
    window.VeloraCart.updateCartBadge();
    const user = await fetchCurrentUser();
    renderAuthNav(user);

    if (requireAuth && !user) {
      const target = encodeURIComponent(window.location.pathname.split('/').pop() || 'index.html');
      window.location.href = `login.html?redirect=${target}`;
      return null;
    }

    return user;
  }

  return {
    init,
    getUser: () => currentUser,
  };
})();
