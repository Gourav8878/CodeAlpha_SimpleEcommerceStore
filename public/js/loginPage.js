document.addEventListener('DOMContentLoaded', async () => {
  const existingUser = await window.VeloraAuth.init();
  const params = new URLSearchParams(window.location.search);
  const rawRedirect = params.get('redirect') || 'index.html';
  const safeRedirect = /^[a-zA-Z0-9_-]+\.html$/.test(rawRedirect) ? rawRedirect : 'index.html';

  if (existingUser) {
    window.location.href = safeRedirect;
    return;
  }

  const form = document.getElementById('login-form');
  const emailInput = document.getElementById('login-email');
  const passwordInput = document.getElementById('login-password');
  const toggleBtn = document.getElementById('toggle-password');
  const errorBox = document.getElementById('login-error');
  const submitBtn = document.getElementById('login-submit-btn');
  const fillDemoBtn = document.getElementById('fill-demo-btn');

  toggleBtn.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    toggleBtn.textContent = isHidden ? 'Hide' : 'Show';
  });

  fillDemoBtn?.addEventListener('click', () => {
    emailInput.value = 'demo@velorastore.com';
    passwordInput.value = 'Demo@1234';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.add('hidden');

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
      errorBox.textContent = 'Please enter both email and password.';
      errorBox.classList.remove('hidden');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in...';

    try {
      await window.VeloraAPI.login({ email, password });
      window.VeloraUI.showToast('Signed in successfully.', 'success');
      window.location.href = safeRedirect;
    } catch (err) {
      errorBox.textContent = err.message || 'Invalid credentials.';
      errorBox.classList.remove('hidden');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign In';
    }
  });
});
