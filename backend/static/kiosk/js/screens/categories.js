/* =========================================================
   Screen 2 — Menu Categories
   ========================================================= */
const CategoriesScreen = {
  render() {
    const count = AppState.getCartCount();

    document.getElementById('app').innerHTML = `
      <div style="width:100vw;height:100vh;display:flex;flex-direction:column;">
        <header class="topbar">
          <button class="btn-back" id="btn-back">← Back</button>
          <h2>Our Menu</h2>
          <button class="btn-cart" id="btn-cart" title="View cart">
            🛒
            <span class="cart-badge ${count === 0 ? 'hidden' : ''}" id="cart-badge">${count}</span>
          </button>
        </header>
        <div class="scroll-area">
          <div class="grid-3" id="categories-grid"></div>
        </div>
      </div>
    `;

    document.getElementById('btn-back').addEventListener('click', () => Router.navigate('#welcome'));
    document.getElementById('btn-cart').addEventListener('click', () => Router.navigate('#cart'));

    // Render categories (use cached menu or fetch)
    this._renderGrid();
  },

  async _renderGrid() {
    const grid = document.getElementById('categories-grid');
    if (!grid) return;

    if (!AppState.menu) {
      grid.innerHTML = `<div style="grid-column:1/-1;display:flex;align-items:center;justify-content:center;gap:12px;padding:40px;color:var(--text-muted)">
        <span class="spinner"></span> Loading menu...
      </div>`;

      try {
        const data = await api.getMenu();
        AppState.menu = data;
        if (data.pub) {
          AppState.pubConfig = {
            name:            data.pub.name,
            tax_percent:     data.pub.tax_percent,
            currency_symbol: data.pub.currency_symbol || '₹',
          };
        }
      } catch (e) {
        grid.innerHTML = `
          <div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-muted)">
            <div style="font-size:2rem;margin-bottom:12px">⚠️</div>
            <p>Could not load menu.</p>
            <button class="btn-primary" style="margin-top:16px" id="btn-retry">Retry</button>
          </div>`;
        document.getElementById('btn-retry')?.addEventListener('click', () => this._renderGrid());
        return;
      }
    }

    if (!grid) return; // navigated away during fetch

    const categories = AppState.menu.categories || [];
    if (categories.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;padding:40px;text-align:center;color:var(--text-muted)">No categories found.</div>`;
      return;
    }

    grid.innerHTML = categories.map(cat => `
      <div class="category-card" data-cat-id="${cat.id}">
        <div class="cat-emoji">${cat.emoji || '🍽️'}</div>
        <div class="cat-name">${cat.name}</div>
      </div>
    `).join('');

    grid.querySelectorAll('.category-card').forEach(card => {
      card.addEventListener('click', () => {
        AppState.selectedCategoryId = card.dataset.catId;
        Router.navigate('#items');
      });
    });
  },

  cleanup() {},
};
