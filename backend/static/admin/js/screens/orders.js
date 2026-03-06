const OrdersScreen = {
  _interval: null,
  _filters: { status: '', date: '', page: 1 },

  render() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('admin-content').innerHTML = `
      <div class="screen-header">
        <div>
          <div class="screen-title">Orders</div>
          <div class="screen-subtitle">Live order queue — auto-refreshes every 10s</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="font-size:0.72rem;color:var(--text-dim);" id="orders-refresh-ts"></span>
          <button class="btn btn-ghost btn-sm" id="refresh-btn">↻ Refresh</button>
        </div>
      </div>

      <!-- Filters -->
      <div class="filter-bar">
        <select class="form-select" id="filter-status">
          <option value="">All Statuses</option>
          <option value="created">Created</option>
          <option value="payment_pending">Payment Pending</option>
          <option value="payment_success">Paid</option>
          <option value="printed">Printed</option>
          <option value="served">Served</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <input class="form-input" id="filter-date" type="date" value="${today}" style="min-width:140px;" />
        <button class="btn btn-ghost btn-sm" id="filter-clear">Clear Date</button>
      </div>

      <!-- Table -->
      <div class="card">
        <div id="orders-table-wrap">
          <div class="loading-state"><div class="spinner"></div>Loading orders…</div>
        </div>
      </div>
    `;

    // Filter handlers
    document.getElementById('filter-status').value = this._filters.status;
    document.getElementById('filter-date').value = this._filters.date || today;

    document.getElementById('filter-status').addEventListener('change', e => { this._filters.status = e.target.value; this._filters.page = 1; this._load(); });
    document.getElementById('filter-date').addEventListener('change', e => { this._filters.date = e.target.value; this._filters.page = 1; this._load(); });
    document.getElementById('filter-clear').addEventListener('click', () => { this._filters.date = ''; document.getElementById('filter-date').value = ''; this._filters.page = 1; this._load(); });
    document.getElementById('refresh-btn').addEventListener('click', () => this._load());

    this._load();
    this._interval = setInterval(() => this._load(), 10000);
  },

  async _load() {
    try {
      const data = await adminApi.getOrders({ status: this._filters.status, date: this._filters.date, page: this._filters.page, per_page: 25 });
      this._draw(data);
      const ts = document.getElementById('orders-refresh-ts');
      if (ts) ts.textContent = 'Updated ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch (e) {
      const wrap = document.getElementById('orders-table-wrap');
      if (wrap) wrap.innerHTML = `<p style="color:var(--red);padding:20px;">${e.message}</p>`;
    }
  },

  _draw({ orders, total, page, pages }) {
    const wrap = document.getElementById('orders-table-wrap');
    if (!wrap) return;
    wrap.innerHTML = `
      <div class="table-wrap" style="border:none;border-radius:0;">
        <table>
          <thead><tr>
            <th>Order #</th><th>Time</th><th>Items</th><th>Subtotal</th><th>GST</th><th>Total</th><th>Method</th><th>Status</th><th>Actions</th>
          </tr></thead>
          <tbody>
            ${orders.length === 0
              ? `<tr><td colspan="9" class="table-empty">No orders match the current filters.</td></tr>`
              : orders.map(o => `
              <tr>
                <td class="fw-700" style="cursor:pointer;color:var(--gold)" onclick="OrdersScreen._openDetail('${o.id}')">#${o.order_number}</td>
                <td style="color:var(--text-muted);white-space:nowrap">${new Date(o.created_at).toLocaleString('en-IN', {day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</td>
                <td style="color:var(--text-muted);">—</td>
                <td>₹${o.subtotal.toFixed(2)}</td>
                <td style="color:var(--text-dim)">₹${o.tax_amount.toFixed(2)}</td>
                <td class="fw-700">₹${o.total_amount.toFixed(2)}</td>
                <td style="color:var(--text-muted);text-transform:uppercase;font-size:0.72rem;">${o.payment_method || '—'}</td>
                <td>${statusBadge(o.status)}</td>
                <td>
                  <select class="status-select" onchange="OrdersScreen._updateStatus('${o.id}', this)">
                    ${['created','payment_pending','payment_success','printed','served','completed','cancelled'].map(s =>
                      `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s.replace(/_/g,' ')}</option>`
                    ).join('')}
                  </select>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
      ${pages > 1 ? `
      <div class="pagination">
        <span>${total} orders · Page ${page} of ${pages}</span>
        ${page > 1 ? `<button class="btn btn-ghost btn-sm" onclick="OrdersScreen._page(${page-1})">← Prev</button>` : ''}
        ${page < pages ? `<button class="btn btn-ghost btn-sm" onclick="OrdersScreen._page(${page+1})">Next →</button>` : ''}
      </div>` : ''}
    `;
  },

  _page(p) { this._filters.page = p; this._load(); },

  async _updateStatus(id, select) {
    const newStatus = select.value;
    const original  = select.dataset.original || select.value;
    try {
      await adminApi.updateOrderStatus(id, newStatus);
      select.dataset.original = newStatus;
      Toast.success(`Order status → ${newStatus.replace(/_/g,' ')}`);
      // Refresh the row badge without reloading the full table
      const row = select.closest('tr');
      if (row) row.cells[7].innerHTML = statusBadge(newStatus);
    } catch (e) {
      select.value = original;
      Toast.error(e.message);
    }
  },

  async _openDetail(id) {
    try {
      const order = await adminApi.getOrder(id);
      openModal(`
        <div class="modal modal-wide">
          <div class="modal-header">
            <h3 class="modal-title">Order #${order.order_number}</h3>
            <button class="modal-close">✕</button>
          </div>
          <div class="modal-body">
            <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px;">
              ${statusBadge(order.status)}
              <span style="font-size:0.78rem;color:var(--text-muted);">
                🕐 ${new Date(order.created_at).toLocaleString('en-IN')}
              </span>
              ${order.paid_at ? `<span style="font-size:0.78rem;color:var(--green);">✓ Paid ${order.paid_at}</span>` : ''}
              ${order.payment_method ? `<span class="badge badge-blue">${order.payment_method.toUpperCase()}</span>` : ''}
            </div>
            <div class="order-detail-items">
              ${(order.items || []).map(i => `
                <div class="order-detail-item">
                  <span>${i.emoji || ''} ${i.name} × ${i.qty}</span>
                  <span class="fw-700">₹${Number(i.subtotal).toFixed(2)}</span>
                </div>`).join('')}
            </div>
            <div class="order-totals">
              <div class="order-total-row"><span>Subtotal</span><span>₹${order.subtotal.toFixed(2)}</span></div>
              <div class="order-total-row"><span>GST</span><span>₹${order.tax_amount.toFixed(2)}</span></div>
              <div class="order-total-row big"><span>Total Paid</span><span style="color:var(--gold)">₹${order.total_amount.toFixed(2)}</span></div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" onclick="closeModal()">Close</button>
          </div>
        </div>
      `);
    } catch (e) { Toast.error(e.message); }
  },

  cleanup() {
    clearInterval(this._interval);
    this._interval = null;
  },
};
