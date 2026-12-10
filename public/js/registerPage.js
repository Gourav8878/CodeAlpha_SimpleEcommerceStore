document.addEventListener('DOMContentLoaded', async () => {
  const existingUser = await window.VeloraAuth.init();
  if (existingUser) {
    window.location.href = 'index.html';
    return;
  }

  const form = document.getElementById('register-form');
  const nameInput = document.getElementById('reg-name');
  const emailInput = document.getElementById('reg-email');
  const passwordInput = document.getElementById('reg-password');
  const confirmInput = document.getElementById('reg-confirm-password');
  const errorBox = document.getElementById('register-error');
  const submitBtn = document.getElementById('register-submit-btn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.add('hidden');

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmInput.value;

    if (name.length < 2) {
      errorBox.textContent = 'Full name must be at least 2 characters.';
      errorBox.classList.remove('hidden');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      errorBox.textContent = 'Please enter a valid email address.';
      errorBox.classList.remove('hidden');
      return;
    }
    if (password.length < 6) {
      errorBox.textContent = 'Password must be at least 6 characters long.';
      errorBox.classList.remove('hidden');
      return;
    }
    if (password !== confirmPassword) {
      errorBox.textContent = 'Passwords do not match.';
      errorBox.classList.remove('hidden');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating Account...';

    try {
      await window.VeloraAPI.register({ name, email, password });
      window.VeloraUI.showToast('Account created successfully.', 'success');
      window.location.href = 'index.html';
    } catch (err) {
      errorBox.textContent = err.message || 'Unable to register.';
      errorBox.classList.remove('hidden');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Account';
    }
  });
});
