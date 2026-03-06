/* =========================================================
   AppState — single source of truth for the kiosk session
   ========================================================= */
const AppState = {
  // Session data
  cart:              [],
  currentOrder:      null,
  currentPayment:    null,
  menu:              null,      // { categories: [], items: [] }
  pubConfig:         { name: 'The Crown Pub', tax_percent: 18, currency_symbol: '₹' },

  // Navigation context
  selectedCategoryId: null,
  selectedItemId:     null,

  // Device — loaded from localStorage (set via seed.py output)
  // Falls back to 'dev-token' which is accepted in FLASK_ENV=development
  get deviceToken() {
    return localStorage.getItem('device_token') || 'dev-token';
  },

  // ── Cart helpers ────────────────────────────────────────

  addToCart(item) {
    const existing = this.cart.find(c => c.id === item.id);
    if (existing) {
      existing.qty++;
    } else {
      this.cart.push({ id: item.id, name: item.name, price: item.price, emoji: item.emoji, qty: 1 });
    }
  },

  updateQty(itemId, qty) {
    if (qty <= 0) {
      this.cart = this.cart.filter(c => c.id !== itemId);
    } else {
      const item = this.cart.find(c => c.id === itemId);
      if (item) item.qty = qty;
    }
  },

  removeFromCart(itemId) {
    this.cart = this.cart.filter(c => c.id !== itemId);
  },

  clearCart() { this.cart = []; },

  getCartCount() {
    return this.cart.reduce((sum, i) => sum + i.qty, 0);
  },

  getSubtotal() {
    return this.cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  },

  getTax() {
    return Math.round(this.getSubtotal() * this.pubConfig.tax_percent / 100 * 100) / 100;
  },

  getTotal() {
    return Math.round((this.getSubtotal() + this.getTax()) * 100) / 100;
  },

  // ── Session reset ───────────────────────────────────────

  resetSession() {
    this.cart              = [];
    this.currentOrder      = null;
    this.currentPayment    = null;
    this.selectedCategoryId = null;
    this.selectedItemId    = null;
  },
};
