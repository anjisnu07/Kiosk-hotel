/* =========================================================
   Screen 3 — Item List (within a category)
   ========================================================= */
const ItemsScreen = {
  render() {
    const catId = AppState.selectedCategoryId;
    const cat   = (AppState.menu?.categories || []).find(c => c.id === catId);
    const count = AppState.getCartCount();

    document.getElementById('app').innerHTML = `
      <div style="width:100vw;height:100vh;display:flex;flex-direction:column;">
        <header class="topbar">
          <button class="btn-back" id="btn-back">← Back</button>
          <h2 id="cat-title">${cat ? cat.name : 'Menu'}</h2>
          <button class="btn-cart" id="btn-cart" title="View cart">
            🛒
            <span class="cart-badge ${count === 0 ? 'hidden' : ''}" id="cart-badge">${count}</span>
          </button>
        </header>
        <div class="scroll-area">
          <div class="grid-2" id="items-grid"></div>
        </div>
      </div>
    `;

    document.getElementById('btn-back').addEventListener('click', () => Router.navigate('#categories'));
    document.getElementById('btn-cart').addEventListener('click', () => Router.navigate('#cart'));

    this._renderItems(catId);
  },

  _renderItems(catId) {
    const grid  = document.getElementById('items-grid');
    if (!grid) return;

    const allItems = AppState.menu?.items || [];
    const items    = allItems.filter(i => i.category_id === catId);

    if (items.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;padding:40px;text-align:center;color:var(--text-muted)">No items in this category.</div>`;
      return;
    }

    grid.innerHTML = items.map(item => `
      <div class="item-card ${item.is_available ? '' : 'unavailable'}" data-item-id="${item.id}">
        <div class="item-emoji item-tap" data-item-id="${item.id}">${item.emoji || '🍽️'}</div>
        <div class="item-body item-tap" data-item-id="${item.id}">
          <div class="item-name">${item.name}</div>
          <div class="item-desc">${item.description || ''}</div>
        </div>
        <div class="item-footer">
          <span class="item-price">${AppState.pubConfig.currency_symbol}${item.price}</span>
          ${item.is_available
            ? `<button class="btn-add" data-item-id="${item.id}">+ Add</button>`
            : `<span class="unavail-badge">Unavailable</span>`
          }
        </div>
      </div>
    `).join('');

    // "Add" button — add to cart and flash
    grid.querySelectorAll('.btn-add').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id   = btn.dataset.itemId;
        const item = allItems.find(i => i.id === id);
        if (!item) return;

        AppState.addToCart(item);
        this._updateBadge();

        // Flash feedback on button
        btn.textContent = '✓ Added';
        btn.classList.add('flash');
        setTimeout(() => {
          if (document.contains(btn)) {
            btn.textContent = '+ Add';
            btn.classList.remove('flash');
          }
        }, 700);
      });
    });

    // Tap item card body → item detail
    grid.querySelectorAll('.item-tap').forEach(el => {
      el.addEventListener('click', () => {
        if (!el.closest('.item-card').classList.contains('unavailable')) {
          AppState.selectedItemId = el.dataset.itemId;
          Router.navigate('#item-detail');
        }
      });
    });
  },

  _updateBadge() {
    const badge = document.getElementById('cart-badge');
    if (!badge) return;
    const count = AppState.getCartCount();
    badge.textContent = count;
    badge.classList.toggle('hidden', count === 0);
  },

  cleanup() {},
};
