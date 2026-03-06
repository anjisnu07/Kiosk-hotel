/* =========================================================
   Screen 5 — Cart
   ========================================================= */
const CartScreen = {
  _submitting: false,

  render() {
    document.getElementById('app').innerHTML = `
      <div class="cart-screen">
        <header class="topbar">
          <button class="btn-back" id="btn-back">← Menu</button>
          <h2>Your Order</h2>
          <button class="btn-ghost" id="btn-clear">Clear</button>
        </header>
        <div class="cart-items-wrap" id="cart-items-wrap"></div>
        <footer class="cart-footer">
          <table class="totals-table">
            <tr><td>Subtotal</td><td id="t-subtotal">₹0</td></tr>
            <tr><td>GST (${AppState.pubConfig.tax_percent}%)</td><td id="t-tax">₹0</td></tr>
            <tr class="total-final"><td>Total</td><td id="t-total">₹0</td></tr>
          </table>
          <button class="btn-pay" id="btn-pay">Proceed to Pay</button>
        </footer>
      </div>
    `;

    document.getElementById('btn-back').addEventListener('click', () => Router.navigate('#categories'));
    document.getElementById('btn-clear').addEventListener('click', () => {
      AppState.clearCart();
      this._renderItems();
      this._updateTotals();
    });
    document.getElementById('btn-pay').addEventListener('click', () => this._handlePay());

    this._renderItems();
    this._updateTotals();
  },

  _renderItems() {
    const wrap    = document.getElementById('cart-items-wrap');
    const payBtn  = document.getElementById('btn-pay');
    if (!wrap) return;

    if (AppState.cart.length === 0) {
      wrap.innerHTML = `
        <div class="cart-empty">
          <div class="empty-icon">🛒</div>
          <p>Your cart is empty</p>
          <p style="font-size:0.9rem;color:var(--text-dim)">Go back and add some items</p>
        </div>`;
      if (payBtn) payBtn.disabled = true;
      return;
    }

    if (payBtn) payBtn.disabled = false;

    wrap.innerHTML = AppState.cart.map(item => `
      <div class="cart-row" data-item-id="${item.id}">
        <div class="cart-row-emoji">${item.emoji || '🍽️'}</div>
        <div class="cart-row-info">
          <div class="cart-row-name">${item.name}</div>
          <div class="cart-row-price">₹${item.price} each</div>
        </div>
        <div class="cart-row-controls">
          <button class="cart-qty-btn btn-cart-minus" data-item-id="${item.id}">−</button>
          <span class="cart-qty-num">${item.qty}</span>
          <button class="cart-qty-btn btn-cart-plus" data-item-id="${item.id}">+</button>
        </div>
        <div class="cart-row-subtotal">₹${(item.price * item.qty).toFixed(0)}</div>
        <button class="btn-remove-row" data-item-id="${item.id}" title="Remove">✕</button>
      </div>
    `).join('');

    wrap.querySelectorAll('.btn-cart-minus').forEach(btn => {
      btn.addEventListener('click', () => {
        const id   = btn.dataset.itemId;
        const item = AppState.cart.find(c => c.id === id);
        if (item) AppState.updateQty(id, item.qty - 1);
        this._renderItems();
        this._updateTotals();
      });
    });

    wrap.querySelectorAll('.btn-cart-plus').forEach(btn => {
      btn.addEventListener('click', () => {
        const id   = btn.dataset.itemId;
        const item = AppState.cart.find(c => c.id === id);
        if (item) AppState.updateQty(id, item.qty + 1);
        this._renderItems();
        this._updateTotals();
      });
    });

    wrap.querySelectorAll('.btn-remove-row').forEach(btn => {
      btn.addEventListener('click', () => {
        AppState.removeFromCart(btn.dataset.itemId);
        this._renderItems();
        this._updateTotals();
      });
    });
  },

  _updateTotals() {
    const sym = AppState.pubConfig.currency_symbol;
    const sub = document.getElementById('t-subtotal');
    const tax = document.getElementById('t-tax');
    const tot = document.getElementById('t-total');
    if (sub) sub.textContent = `${sym}${AppState.getSubtotal().toFixed(2)}`;
    if (tax) tax.textContent = `${sym}${AppState.getTax().toFixed(2)}`;
    if (tot) tot.textContent = `${sym}${AppState.getTotal().toFixed(2)}`;
  },

  async _handlePay() {
    if (this._submitting) return;
    if (AppState.cart.length === 0) return;

    this._submitting = true;
    const btn = document.getElementById('btn-pay');
    if (btn) { btn.disabled = true; btn.textContent = 'Creating order...'; }

    try {
      const cartPayload = AppState.cart.map(i => ({ id: i.id, name: i.name, price: i.price, qty: i.qty }));
      const order = await api.createOrder(cartPayload);
      AppState.currentOrder = order;
      Router.navigate('#payment');
    } catch (e) {
      ErrorModal.show(e.message, { title: 'Order Failed', icon: '⚠️' });
      if (btn) { btn.disabled = false; btn.textContent = 'Proceed to Pay'; }
    } finally {
      this._submitting = false;
    }
  },

  cleanup() { this._submitting = false; },
};
