/* =========================================================
   Screen 4 — Item Detail
   ========================================================= */
const ItemDetailScreen = {
  _qty: 1,

  render() {
    this._qty = 1;
    const item = (AppState.menu?.items || []).find(i => i.id === AppState.selectedItemId);

    if (!item) {
      Router.navigate('#items');
      return;
    }

    document.getElementById('app').innerHTML = `
      <div class="detail-screen">
        <div class="detail-image-wrap">
          <span style="font-size:9rem;">${item.emoji || '🍽️'}</span>
          <button class="detail-back-btn" id="btn-back">← Back</button>
        </div>
        <div class="detail-body">
          <h2 class="detail-name">${item.name}</h2>
          <p class="detail-desc">${item.description || ''}</p>
          <div class="detail-price-line">${AppState.pubConfig.currency_symbol}${item.price}</div>

          <div class="qty-row">
            <button class="qty-btn" id="btn-minus" disabled>−</button>
            <span class="qty-num" id="qty-num">1</span>
            <button class="qty-btn" id="btn-plus">+</button>
          </div>

          <button class="btn-add-to-cart" id="btn-add-cart">
            Add to Cart &mdash; ${AppState.pubConfig.currency_symbol}<span id="line-total">${item.price}</span>
          </button>
        </div>
      </div>
    `;

    // Back
    document.getElementById('btn-back').addEventListener('click', () => Router.navigate('#items'));

    // Qty controls
    const minusBtn   = document.getElementById('btn-minus');
    const plusBtn    = document.getElementById('btn-plus');
    const qtyDisplay = document.getElementById('qty-num');
    const lineTotal  = document.getElementById('line-total');

    const updateQtyDisplay = () => {
      qtyDisplay.textContent  = this._qty;
      lineTotal.textContent   = (item.price * this._qty).toFixed(0);
      minusBtn.disabled       = this._qty <= 1;
    };

    minusBtn.addEventListener('click', () => { if (this._qty > 1) { this._qty--; updateQtyDisplay(); } });
    plusBtn.addEventListener('click',  () => { this._qty++; updateQtyDisplay(); });

    // Add to Cart
    document.getElementById('btn-add-cart').addEventListener('click', () => {
      for (let i = 0; i < this._qty; i++) {
        AppState.addToCart(item);
      }
      Router.navigate('#items');
    });
  },

  cleanup() { this._qty = 1; },
};
