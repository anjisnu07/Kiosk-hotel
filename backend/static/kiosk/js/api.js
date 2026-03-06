/* =========================================================
   api.js — fetch wrapper for the Flask backend
   All methods return the `data` field on success,
   or throw an Error on failure.
   ========================================================= */
const api = {
  BASE: '/api/v1/kiosk',

  async _fetch(path, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      'X-Device-Token': AppState.deviceToken,
      ...(options.headers || {}),
    };

    let res;
    try {
      res = await fetch(this.BASE + path, { ...options, headers });
    } catch (networkErr) {
      throw new Error('Network error — check your connection.');
    }

    const json = await res.json().catch(() => null);
    if (!json) throw new Error('Invalid response from server.');

    if (!json.success) {
      throw new Error(json.error?.message || 'Something went wrong.');
    }

    return json.data;
  },

  // ── Pub config ───────────────────────────────────────────
  getPubConfig() {
    return this._fetch('/pub/config');
  },

  // ── Menu ─────────────────────────────────────────────────
  getMenu() {
    return this._fetch('/menu');
  },

  // ── Orders ───────────────────────────────────────────────
  createOrder(items) {
    return this._fetch('/orders', {
      method: 'POST',
      body: JSON.stringify({ items }),
    });
  },

  getOrder(orderId) {
    return this._fetch(`/orders/${orderId}`);
  },

  cancelOrder(orderId) {
    return this._fetch(`/orders/${orderId}/cancel`, { method: 'PATCH' });
  },

  confirmPayment(orderId) {
    return this._fetch(`/payments/${orderId}/confirm`, { method: 'POST' });
  },

  // ── Payments ─────────────────────────────────────────────
  initiatePayment(orderId) {
    return this._fetch('/payments/initiate', {
      method: 'POST',
      body: JSON.stringify({ order_id: orderId }),
    });
  },

  getPaymentStatus(orderId) {
    return this._fetch(`/payments/${orderId}/status`);
  },

  // ── Device ───────────────────────────────────────────────
  sendHeartbeat() {
    return this._fetch('/device/heartbeat', { method: 'POST' }).catch(() => {});
  },
};
