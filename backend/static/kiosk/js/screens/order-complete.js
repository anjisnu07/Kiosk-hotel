/* =========================================================
   Screen 8 — Order Complete
   ========================================================= */
const OrderCompleteScreen = {
  _countdownId: null,
  _fillTimer:   null,

  render() {
    const order = AppState.currentOrder;
    const num   = order ? order.order_number : '—';

    document.getElementById('app').innerHTML = `
      <div class="complete-screen" style="position:relative;">
        <p class="complete-label">Your Order Number</p>
        <div class="order-num-giant" id="order-num-giant">${num}</div>
        <p class="complete-instruction">
          Please show this number at the counter to collect your order
        </p>
        <div class="return-progress-wrap">
          <div class="return-bar">
            <div class="return-fill" id="return-fill" style="width:100%"></div>
          </div>
          <p class="return-text">Returning to start in <span id="return-sec">15</span>s</p>
        </div>
        <p class="complete-pub-name">${AppState.pubConfig.name}</p>
      </div>
    `;

    const secEl  = document.getElementById('return-sec');
    const fill   = document.getElementById('return-fill');
    const total  = 15;

    // Animate the progress bar shrinking to 0 over 15s
    // We use inline width updates every second
    this._countdownId = Countdown.start(
      total,
      null, // we handle display manually
      () => {
        AppState.resetSession();
        Router.navigate('#welcome');
      },
      (remaining) => {
        if (secEl) secEl.textContent = remaining;
        if (fill)  fill.style.width  = `${(remaining / total) * 100}%`;
      }
    );
  },

  cleanup() {
    clearInterval(this._countdownId);
    clearTimeout(this._fillTimer);
    this._countdownId = null;
    this._fillTimer   = null;
  },
};
