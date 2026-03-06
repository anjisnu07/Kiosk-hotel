/* =========================================================
   ErrorModal — full-screen overlay modal for error messages
   ========================================================= */
const ErrorModal = {
  _timer: null,

  show(message, { title = 'Something went wrong', icon = '⚠️', onClose, autoDismiss = 0 } = {}) {
    // Remove any existing modal
    this.hide();

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'error-modal';
    overlay.innerHTML = `
      <div class="modal-box">
        <div class="modal-icon">${icon}</div>
        <div class="modal-title">${title}</div>
        <div class="modal-message">${message}</div>
        <button class="modal-btn" id="modal-ok-btn">OK</button>
      </div>
    `;

    document.body.appendChild(overlay);

    const close = () => {
      this.hide();
      if (onClose) onClose();
    };

    overlay.querySelector('#modal-ok-btn').addEventListener('click', close);

    if (autoDismiss > 0) {
      this._timer = setTimeout(close, autoDismiss);
    }
  },

  hide() {
    clearTimeout(this._timer);
    const existing = document.getElementById('error-modal');
    if (existing) existing.remove();
  },
};
