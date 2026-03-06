const MenuScreen = {
  _tab: 'categories',

  render() {
    document.getElementById('admin-content').innerHTML = `
      <div class="screen-header">
        <div>
          <div class="screen-title">Menu Management</div>
          <div class="screen-subtitle">Manage categories and items shown on the kiosk</div>
        </div>
        <button class="btn btn-primary" id="menu-add-btn">+ Add</button>
      </div>
      <div class="tabs">
        <button class="tab-btn ${this._tab === 'categories' ? 'active' : ''}" data-tab="categories">Categories</button>
        <button class="tab-btn ${this._tab === 'items' ? 'active' : ''}" data-tab="items">Items</button>
      </div>
      <div id="menu-tab-content"></div>
    `;

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this._tab = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('menu-add-btn').textContent = this._tab === 'categories' ? '+ Add Category' : '+ Add Item';
        this._renderTab();
      });
    });

    document.getElementById('menu-add-btn').textContent = this._tab === 'categories' ? '+ Add Category' : '+ Add Item';
    document.getElementById('menu-add-btn').addEventListener('click', () => {
      if (this._tab === 'categories') this._openCategoryModal();
      else this._openItemModal();
    });

    this._renderTab();
  },

  async _renderTab() {
    const el = document.getElementById('menu-tab-content');
    el.innerHTML = `<div class="loading-state"><div class="spinner"></div>Loading…</div>`;
    if (this._tab === 'categories') await this._renderCategories(el);
    else await this._renderItems(el);
  },

  async _renderCategories(el) {
    try {
      const cats = await adminApi.getCategories();
      el.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead><tr>
              <th>Category</th><th>Order</th><th>Status</th><th style="text-align:right">Actions</th>
            </tr></thead>
            <tbody>
              ${cats.length === 0
                ? `<tr><td colspan="4" class="table-empty">No categories yet. Click "+ Add Category" to create one.</td></tr>`
                : cats.map(c => `
                <tr>
                  <td>
                    <div style="display:flex;align-items:center;gap:10px;">
                      <div class="cat-emoji">${c.emoji}</div>
                      <span style="font-weight:600;">${c.name}</span>
                    </div>
                  </td>
                  <td style="color:var(--text-muted)">${c.display_order}</td>
                  <td><span class="badge ${c.is_active ? 'badge-green' : 'badge-red'}">${c.is_active ? 'Active' : 'Hidden'}</span></td>
                  <td style="text-align:right;">
                    <div style="display:flex;gap:6px;justify-content:flex-end;">
                      <button class="btn btn-ghost btn-sm" onclick="MenuScreen._openCategoryModal(${JSON.stringify(c).replace(/"/g, '&quot;')})">Edit</button>
                      <button class="btn btn-danger btn-sm" onclick="MenuScreen._deleteCategory('${c.id}','${c.name}')">Delete</button>
                    </div>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    } catch (e) { el.innerHTML = `<p style="color:var(--red);padding:20px">${e.message}</p>`; }
  },

  async _renderItems(el) {
    try {
      const [cats, items] = await Promise.all([adminApi.getCategories(), adminApi.getItems()]);
      const catMap = Object.fromEntries(cats.map(c => [c.id, c]));

      // Category filter
      el.innerHTML = `
        <div class="filter-bar" style="margin-bottom:12px;">
          <select class="form-select" id="cat-filter" style="min-width:160px;">
            <option value="">All Categories</option>
            ${cats.map(c => `<option value="${c.id}">${c.emoji} ${c.name}</option>`).join('')}
          </select>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr>
              <th>Item</th><th>Category</th><th>Price</th><th>Available</th><th style="text-align:right">Actions</th>
            </tr></thead>
            <tbody id="items-tbody">
              ${this._itemRows(items, catMap)}
            </tbody>
          </table>
        </div>`;

      document.getElementById('cat-filter').addEventListener('change', async e => {
        const tbody = document.getElementById('items-tbody');
        tbody.innerHTML = `<tr><td colspan="5" class="table-empty"><div class="spinner" style="margin:0 auto;"></div></td></tr>`;
        const filtered = await adminApi.getItems(e.target.value);
        tbody.innerHTML = this._itemRows(filtered, catMap);
      });
    } catch (e) { el.innerHTML = `<p style="color:var(--red);padding:20px">${e.message}</p>`; }
  },

  _itemRows(items, catMap) {
    if (items.length === 0) return `<tr><td colspan="5" class="table-empty">No items found.</td></tr>`;
    return items.map(item => `
      <tr>
        <td>
          <div class="item-name-cell">
            <div class="item-emoji">${item.emoji}</div>
            <div>
              <div class="item-name">${item.name}</div>
              <div class="item-desc">${item.description || ''}</div>
            </div>
          </div>
        </td>
        <td style="color:var(--text-muted);">${catMap[item.category_id]?.name || '—'}</td>
        <td class="fw-700">₹${Number(item.price).toFixed(2)}</td>
        <td>
          <label class="toggle" title="Toggle availability">
            <input type="checkbox" ${item.is_available ? 'checked' : ''} onchange="MenuScreen._toggleAvail('${item.id}', this)">
            <span class="toggle-track"></span>
          </label>
        </td>
        <td style="text-align:right;">
          <div style="display:flex;gap:6px;justify-content:flex-end;">
            <button class="btn btn-ghost btn-sm" onclick="MenuScreen._openItemModal(${JSON.stringify(item).replace(/"/g, '&quot;')})">Edit</button>
            <button class="btn btn-danger btn-sm" onclick="MenuScreen._deleteItem('${item.id}','${item.name}')">Delete</button>
          </div>
        </td>
      </tr>`).join('');
  },

  async _toggleAvail(id, checkbox) {
    try {
      const result = await adminApi.toggleAvailability(id);
      checkbox.checked = result.is_available;
      Toast.success(result.is_available ? 'Item marked available' : 'Item hidden from kiosk');
    } catch (e) {
      checkbox.checked = !checkbox.checked;
      Toast.error(e.message);
    }
  },

  _openCategoryModal(cat = null) {
    const editing = !!cat;
    openModal(`
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">${editing ? 'Edit Category' : 'Add Category'}</h3>
          <button class="modal-close">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-row">
            <div class="form-group" style="grid-column:1/3">
              <label class="form-label">Name *</label>
              <input class="form-input" id="cat-name" value="${editing ? cat.name : ''}" placeholder="e.g. Cocktails" required />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Emoji</label>
              <input class="form-input" id="cat-emoji" value="${editing ? cat.emoji : '🍽️'}" placeholder="🍽️" maxlength="4" />
            </div>
            <div class="form-group">
              <label class="form-label">Display Order</label>
              <input class="form-input" id="cat-order" type="number" value="${editing ? cat.display_order : 0}" min="0" />
            </div>
          </div>
          ${editing ? `
          <div class="form-group">
            <label class="form-label">Status</label>
            <select class="form-select" id="cat-active">
              <option value="true" ${cat.is_active ? 'selected' : ''}>Active</option>
              <option value="false" ${!cat.is_active ? 'selected' : ''}>Hidden</option>
            </select>
          </div>` : ''}
          <div id="cat-error" class="form-error" style="display:none;"></div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
          <button class="btn btn-primary" id="cat-save">${editing ? 'Save Changes' : 'Create'}</button>
        </div>
      </div>
    `);

    document.getElementById('cat-save').addEventListener('click', async () => {
      const btn  = document.getElementById('cat-save');
      const errEl = document.getElementById('cat-error');
      const data = {
        name:          document.getElementById('cat-name').value.trim(),
        emoji:         document.getElementById('cat-emoji').value.trim() || '🍽️',
        display_order: parseInt(document.getElementById('cat-order').value) || 0,
        ...(editing ? { is_active: document.getElementById('cat-active').value === 'true' } : {}),
      };
      if (!data.name) { errEl.textContent = 'Name is required.'; errEl.style.display = 'block'; return; }

      btn.disabled = true; btn.textContent = 'Saving…';
      try {
        if (editing) await adminApi.updateCategory(cat.id, data);
        else         await adminApi.createCategory(data);
        closeModal();
        Toast.success(editing ? 'Category updated.' : 'Category created.');
        this._renderTab();
      } catch (e) { errEl.textContent = e.message; errEl.style.display = 'block'; btn.disabled = false; btn.textContent = editing ? 'Save Changes' : 'Create'; }
    });
  },

  _openItemModal(item = null) {
    const editing = !!item;
    adminApi.getCategories().then(cats => {
      openModal(`
        <div class="modal modal-wide">
          <div class="modal-header">
            <h3 class="modal-title">${editing ? 'Edit Item' : 'Add Item'}</h3>
            <button class="modal-close">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Name *</label>
              <input class="form-input" id="item-name" value="${editing ? item.name : ''}" placeholder="e.g. Kingfisher Strong" required />
            </div>
            <div class="form-group">
              <label class="form-label">Description</label>
              <textarea class="form-textarea" id="item-desc" placeholder="Short description shown on kiosk">${editing ? (item.description || '') : ''}</textarea>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Category *</label>
                <select class="form-select" id="item-cat">
                  ${cats.map(c => `<option value="${c.id}" ${editing && item.category_id === c.id ? 'selected' : ''}>${c.emoji} ${c.name}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Price (₹) *</label>
                <input class="form-input" id="item-price" type="number" step="0.01" min="0" value="${editing ? item.price : ''}" placeholder="0.00" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Emoji</label>
                <input class="form-input" id="item-emoji" value="${editing ? item.emoji : '🍽️'}" maxlength="4" />
              </div>
              <div class="form-group">
                <label class="form-label">Display Order</label>
                <input class="form-input" id="item-order" type="number" value="${editing ? (item.display_order || 0) : 0}" min="0" />
              </div>
            </div>
            <div class="form-group" style="display:flex;align-items:center;gap:10px;">
              <label class="toggle">
                <input type="checkbox" id="item-avail" ${!editing || item.is_available ? 'checked' : ''}>
                <span class="toggle-track"></span>
              </label>
              <span class="form-label" style="margin:0;">Available on kiosk</span>
            </div>
            <div id="item-error" class="form-error" style="display:none;"></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
            <button class="btn btn-primary" id="item-save">${editing ? 'Save Changes' : 'Create'}</button>
          </div>
        </div>
      `);

      document.getElementById('item-save').addEventListener('click', async () => {
        const btn   = document.getElementById('item-save');
        const errEl = document.getElementById('item-error');
        const data  = {
          name:          document.getElementById('item-name').value.trim(),
          description:   document.getElementById('item-desc').value.trim(),
          category_id:   document.getElementById('item-cat').value,
          price:         parseFloat(document.getElementById('item-price').value),
          emoji:         document.getElementById('item-emoji').value.trim() || '🍽️',
          display_order: parseInt(document.getElementById('item-order').value) || 0,
          is_available:  document.getElementById('item-avail').checked,
        };
        if (!data.name) { errEl.textContent = 'Name is required.'; errEl.style.display = 'block'; return; }
        if (isNaN(data.price) || data.price < 0) { errEl.textContent = 'Enter a valid price.'; errEl.style.display = 'block'; return; }

        btn.disabled = true; btn.textContent = 'Saving…';
        try {
          if (editing) await adminApi.updateItem(item.id, data);
          else         await adminApi.createItem(data);
          closeModal();
          Toast.success(editing ? 'Item updated.' : 'Item created.');
          this._renderTab();
        } catch (e) { errEl.textContent = e.message; errEl.style.display = 'block'; btn.disabled = false; btn.textContent = editing ? 'Save Changes' : 'Create'; }
      });
    });
  },

  async _deleteCategory(id, name) {
    if (!confirm(`Delete category "${name}"? This will also hide all items in it.`)) return;
    try {
      await adminApi.deleteCategory(id);
      Toast.success('Category deleted.');
      this._renderTab();
    } catch (e) { Toast.error(e.message); }
  },

  async _deleteItem(id, name) {
    if (!confirm(`Delete item "${name}"?`)) return;
    try {
      await adminApi.deleteItem(id);
      Toast.success('Item deleted.');
      this._renderTab();
    } catch (e) { Toast.error(e.message); }
  },

  cleanup() {},
};
