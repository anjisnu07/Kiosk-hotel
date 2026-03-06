/* =========================================================
   Screen 7 — Payment Success + Full Bill
   ========================================================= */
const PaymentSuccessScreen = {
  _timer: null,

  render() {
    const order = AppState.currentOrder;
    const r     = order?.receipt_data;   // full receipt object from backend
    const sym   = AppState.pubConfig.currency_symbol;
    const num   = r?.order_number || order?.order_number || '—';

    // Build items rows HTML
    const itemsHtml = (r?.items || []).map(item => `
      <tr>
        <td class="bill-item-name">${item.name}</td>
        <td class="bill-item-qty">x${item.qty}</td>
        <td class="bill-item-price">${sym}${Number(item.price).toFixed(2)}</td>
        <td class="bill-item-sub">${sym}${Number(item.subtotal).toFixed(2)}</td>
      </tr>
    `).join('');

    document.getElementById('app').innerHTML = `
      <div style="width:100vw;height:100vh;display:flex;flex-direction:column;background:var(--bg);">

        <!-- Top success banner -->
        <div class="success-banner">
          <div class="checkmark-circle">✓</div>
          <div>
            <h1 class="success-title">Payment Successful!</h1>
            <p style="color:var(--text-muted);font-size:0.9rem;margin-top:4px;">
              ${r?.paid_at || ''} &nbsp;·&nbsp; ${(r?.method || 'UPI').toUpperCase()}
            </p>
          </div>
        </div>

        <!-- Bill breakdown -->
        <div class="bill-scroll">
          <div class="bill-box">

            <div class="bill-header">
              <div class="bill-pub-name">${r?.pub_name || AppState.pubConfig.name}</div>
              <div class="bill-pub-addr">${r?.pub_address || ''}</div>
              <div class="bill-order-num">Order &nbsp;<strong>#${num}</strong></div>
            </div>

            <div class="bill-divider"></div>

            <table class="bill-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Qty</th>
                  <th>Rate</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>${itemsHtml}</tbody>
            </table>

            <div class="bill-divider"></div>

            <table class="bill-totals">
              <tr>
                <td>Subtotal</td>
                <td>${sym}${Number(r?.subtotal || 0).toFixed(2)}</td>
              </tr>
              <tr>
                <td>GST (${r?.tax_pct || 18}%)</td>
                <td>${sym}${Number(r?.tax || 0).toFixed(2)}</td>
              </tr>
              <tr class="bill-total-row">
                <td>Total Paid</td>
                <td>${sym}${Number(r?.total || 0).toFixed(2)}</td>
              </tr>
            </table>

            <div class="bill-divider"></div>

            <div class="bill-footer-row">
              <span>Paid via ${(r?.method || 'UPI').toUpperCase()}</span>
              <span id="print-msg" class="bill-print-status">
                <span class="spinner" style="width:14px;height:14px;border-width:2px;"></span>
                Printing receipt…
              </span>
            </div>

            <p class="bill-thankyou">Thank you! Collect your order at the counter.</p>

          </div>
        </div>

        <!-- Bottom — auto advance -->
        <div class="success-bottom">
          <p style="color:var(--text-muted);font-size:0.9rem;">
            Proceeding to order number in <span id="adv-sec">5</span>s…
          </p>
          <button class="btn-primary" id="btn-done">Done →</button>
        </div>

      </div>
    `;

    // Print receipt
    if (r) {
      Printer.printReceipt(r).then(printed => {
        const msg = document.getElementById('print-msg');
        if (msg) {
          msg.innerHTML = printed
            ? '<span style="color:var(--success)">✓ Receipt printed</span>'
            : '<span style="color:var(--text-dim)">Print skipped (no printer)</span>';
        }
      });
    }

    // Countdown to auto-advance
    let secs = 5;
    const secEl = document.getElementById('adv-sec');
    this._timer = setInterval(() => {
      secs--;
      if (secEl) secEl.textContent = secs;
      if (secs <= 0) this._advance();
    }, 1000);

    document.getElementById('btn-done').addEventListener('click', () => this._advance());
  },

  _advance() {
    clearInterval(this._timer);
    this._timer = null;
    Router.navigate('#order-complete');
  },

  cleanup() {
    clearInterval(this._timer);
    this._timer = null;
  },
};
