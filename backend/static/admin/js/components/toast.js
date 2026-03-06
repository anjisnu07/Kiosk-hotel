const Toast = {
  _show(message, type, icon, duration = 3500) {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<span class="toast-icon">${icon}</span><span>${message}</span>`;
    const container = document.getElementById('toast-container');
    container.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 300ms'; setTimeout(() => el.remove(), 300); }, duration);
  },
  success(msg) { this._show(msg, 'success', '✓'); },
  error(msg)   { this._show(msg, 'error',   '✕', 5000); },
  info(msg)    { this._show(msg, 'info',     'ℹ'); },
};
