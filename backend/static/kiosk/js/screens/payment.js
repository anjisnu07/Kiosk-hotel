/* =========================================================
   Screen 6 — Payment

   Flow:
   1. Calls /payments/initiate → gets real UPI QR string
      (UPI ID: royanjisnu78@oksbi — actual money goes here)
   2. qrcode.js renders it on screen
   3. Customer scans QR with any UPI app and pays
   4. Customer taps "I Have Paid" button
   5. Backend marks order as payment_success
   6. Screen advances to payment-success

   Polling still runs in background — in Stage 4 the Razorpay
   webhook will flip the status automatically, making the
   "I Have Paid" button unnecessary.
   ========================================================= */
const PaymentScreen = {
  _pollInterval:  null,
  _countdownId:   null,
  _cancelling:    false,
  _confirming:    false,

  render() {
    const order = AppState.currentOrder;
    if (!order) { Router.navigate('#cart'); return; }

    const sym   = AppState.pubConfig.currency_symbol;
    const total = Number(order.total_amount).toFixed(2);

    document.getElementById('app').innerHTML = `
      <div class="payment-screen">
        <header class="topbar">
          <div style="width:80px"></div>
          <h2>Scan &amp; Pay</h2>
          <div style="width:80px"></div>
        </header>

        <div class="payment-body">

          <div class="payment-amount-big">${sym}${total}</div>

          <div class="qr-wrap">
            <div id="qr-code"></div>
            <p class="qr-label">Scan with GPay, PhonePe, Paytm or any UPI app</p>
            <p class="qr-upi-id" id="qr-upi-id" style="font-size:0.78rem;color:var(--text-dim);margin-top:2px;"></p>
          </div>

          <div class="pay-status" id="pay-status">
            <span class="spinner"></span>
            <span class="dots">Waiting for payment</span>
          </div>

          <div style="display:flex;flex-direction:column;align-items:center;gap:4px;">
            <div class="countdown-badge" id="countdown-display">5:00</div>
            <div class="countdown-label">Time remaining</div>
          </div>

        </div>

        <footer class="payment-footer" style="display:flex;flex-direction:column;gap:10px;">
          <button class="btn-pay btn-full" id="btn-paid" disabled>
            I Have Paid &nbsp;✓
          </button>
          <button class="btn-danger btn-full" id="btn-cancel">Cancel Payment</button>
        </footer>
      </div>
    `;

    document.getElementById('btn-cancel').addEventListener('click', () => this._handleCancel());
    document.getElementById('btn-paid').addEventListener('click', () => this._handleConfirm());

    this._initPayment(order);
  },

  async _initPayment(order) {
    let payData;
    try {
      payData = await api.initiatePayment(order.id);
    } catch (e) {
      ErrorModal.show(e.message, {
        title: 'Payment Error',
        icon: '⚠️',
        onClose: () => Router.navigate('#cart'),
      });
      return;
    }

    AppState.currentPayment = payData;

    // Show UPI ID below QR so customer knows where money goes
    const upiEl = document.getElementById('qr-upi-id');
    if (upiEl && payData.upi_id) {
      upiEl.textContent = `Paying to: ${payData.upi_id}`;
    }

    // Render QR code from the real UPI string
    const qrEl = document.getElementById('qr-code');
    if (qrEl && typeof QRCode !== 'undefined') {
      new QRCode(qrEl, {
        text:         payData.qr_string,
        width:        240,
        height:       240,
        colorDark:    '#000000',
        colorLight:   '#ffffff',
        correctLevel: QRCode.CorrectLevel.H,
      });
    } else if (qrEl) {
      qrEl.innerHTML = `
        <div style="width:240px;height:240px;background:#fff;border-radius:8px;
                    display:flex;align-items:center;justify-content:center;
                    color:#333;font-size:0.8rem;text-align:center;padding:16px;">
          QR library loading…<br>Refresh if this persists.
        </div>`;
    }

    // Enable "I Have Paid" button only after QR is shown
    const paidBtn = document.getElementById('btn-paid');
    if (paidBtn) paidBtn.disabled = false;

    // Start 5-minute countdown
    const displayEl = document.getElementById('countdown-display');
    this._countdownId = Countdown.start(300, displayEl, () => this._handleTimeout());

    // Poll status every 4s — will auto-advance when Razorpay webhook fires (Stage 4)
    this._pollInterval = setInterval(() => this._pollStatus(order.id), 4000);
  },

  async _pollStatus(orderId) {
    try {
      const data = await api.getPaymentStatus(orderId);
      if (data.status === 'payment_success') {
        this._onPaymentSuccess();
      } else if (data.status === 'payment_failed') {
        this._cleanup();
        ErrorModal.show('Payment was declined. Please try again.', {
          title: 'Payment Failed', icon: '❌',
          onClose: () => Router.navigate('#cart'),
        });
      }
    } catch { /* network hiccup — keep polling */ }
  },

  async _handleConfirm() {
    if (this._confirming) return;
    this._confirming = true;

    const btn = document.getElementById('btn-paid');
    if (btn) { btn.disabled = true; btn.textContent = 'Confirming…'; }

    const statusEl = document.getElementById('pay-status');
    if (statusEl) statusEl.innerHTML = `<span class="spinner"></span> <span>Confirming your payment…</span>`;

    try {
      const result = await api.confirmPayment(AppState.currentOrder.id);
      // Store the fresh receipt_data returned by confirm endpoint
      if (result.receipt_data) {
        AppState.currentOrder.receipt_data = result.receipt_data;
      }
      this._onPaymentSuccess();
    } catch (e) {
      this._confirming = false;
      if (btn) { btn.disabled = false; btn.textContent = 'I Have Paid ✓'; }
      if (statusEl) statusEl.innerHTML = `<span class="spinner"></span> <span class="dots">Waiting for payment</span>`;
      ErrorModal.show(e.message, { title: 'Confirmation Failed', icon: '⚠️' });
    }
  },

  _onPaymentSuccess() {
    this._cleanup();
    Router.navigate('#payment-success');
  },

  _handleTimeout() {
    this._cleanup();
    if (AppState.currentOrder) {
      api.cancelOrder(AppState.currentOrder.id).catch(() => {});
    }
    ErrorModal.show('No payment received within 5 minutes. Your order has been cancelled.', {
      title: 'Payment Timed Out', icon: '⏰',
      onClose: () => { AppState.resetSession(); Router.navigate('#welcome'); },
    });
  },

  async _handleCancel() {
    if (this._cancelling) return;
    this._cancelling = true;
    this._cleanup();
    if (AppState.currentOrder) {
      try { await api.cancelOrder(AppState.currentOrder.id); } catch {}
    }
    AppState.currentOrder   = null;
    AppState.currentPayment = null;
    Router.navigate('#cart');
  },

  _cleanup() {
    clearInterval(this._pollInterval);
    clearInterval(this._countdownId);
    this._pollInterval = null;
    this._countdownId  = null;
    this._cancelling   = false;
    this._confirming   = false;
  },

  cleanup() { this._cleanup(); },
};
