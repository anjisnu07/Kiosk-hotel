const LoginScreen = {
  render(onSuccess) {
    document.getElementById('login-root').innerHTML = `
      <div class="login-page">
        <div class="login-card">
          <div class="login-logo">
            <div class="login-logo-icon">👑</div>
            <div class="login-logo-text">The Crown Pub</div>
          </div>
          <h2 class="login-title">Welcome back</h2>
          <p class="login-sub">Sign in to your admin account</p>
          <form id="login-form">
            <div class="form-group">
              <label class="form-label">Email</label>
              <input class="form-input" id="l-email" type="email" placeholder="admin@pub.com" required autocomplete="email" />
            </div>
            <div class="form-group">
              <label class="form-label">Password</label>
              <input class="form-input" id="l-pass" type="password" placeholder="••••••••" required autocomplete="current-password" />
            </div>
            <div id="login-error" style="display:none;" class="form-error mb-4">Invalid credentials.</div>
            <button class="btn btn-primary w-full" type="submit" id="login-btn" style="justify-content:center;margin-top:4px;">
              Sign In
            </button>
          </form>
        </div>
      </div>
    `;

    document.getElementById('login-form').addEventListener('submit', async e => {
      e.preventDefault();
      const btn  = document.getElementById('login-btn');
      const err  = document.getElementById('login-error');
      const email = document.getElementById('l-email').value.trim();
      const pass  = document.getElementById('l-pass').value;

      btn.disabled = true;
      btn.textContent = 'Signing in…';
      err.style.display = 'none';

      try {
        await onSuccess(email, pass);
      } catch (ex) {
        err.textContent = ex.message;
        err.style.display = 'block';
        btn.disabled = false;
        btn.textContent = 'Sign In';
      }
    });
  },
};
