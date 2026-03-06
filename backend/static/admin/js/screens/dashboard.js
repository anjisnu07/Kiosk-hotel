const DashboardScreen = {
  _interval: null,

  async render() {
    const content = document.getElementById('admin-content');
    content.innerHTML = `<div class="loading-state"><div class="spinner"></div>Loading dashboard…</div>`;

    try {
      const [summary, topItems, recent] = await Promise.all([
        adminApi.getSummary(),
        adminApi.getTopItems(5),
        adminApi.getOrders({ per_page: 8 }),
      ]);
      this._draw(summary, topItems, recent.orders);
    } catch (e) {
      content.innerHTML = `<p style="color:var(--red);padding:20px;">${e.message}</p>`;
    }

    // Auto-refresh every 30s
    this._interval = setInterval(async () => {
      try {
        const summary = await adminApi.getSummary();
        this._updateKpis(summary);
      } catch { /* silent */ }
    }, 30000);
  },

  _draw(summary, topItems, orders) {
    const sym = '₹';
    document.getElementById('admin-content').innerHTML = `
      <!-- KPI row -->
      <div class="kpi-grid">
        <div class="kpi-card green">
          <div class="kpi-icon">💰</div>
          <div class="kpi-value" id="kpi-revenue">${sym}${summary.revenue.toFixed(2)}</div>
          <div class="kpi-label">Today's Revenue</div>
          <div class="kpi-sub">Paid orders only</div>
        </div>
        <div class="kpi-card blue">
          <div class="kpi-icon">📦</div>
          <div class="kpi-value" id="kpi-orders">${summary.orders}</div>
          <div class="kpi-label">Orders Today</div>
          <div class="kpi-sub">Completed & paid</div>
        </div>
        <div class="kpi-card purple">
          <div class="kpi-icon">📊</div>
          <div class="kpi-value" id="kpi-avg">${sym}${summary.avg_value.toFixed(2)}</div>
          <div class="kpi-label">Avg Order Value</div>
          <div class="kpi-sub">Today</div>
        </div>
        <div class="kpi-card gold">
          <div class="kpi-icon">🏆</div>
          <div class="kpi-value" id="kpi-top" style="font-size:1rem;">${topItems[0]?.name || '—'}</div>
          <div class="kpi-label">Top Seller Today</div>
          <div class="kpi-sub">${topItems[0] ? `${topItems[0].qty_sold} sold · ${sym}${topItems[0].revenue.toFixed(2)}` : 'No data yet'}</div>
        </div>
      </div>

      <!-- Two-column row -->
      <div style="display:grid;grid-template-columns:1fr 320px;gap:16px;align-items:start;">

        <!-- Recent orders -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">Recent Orders</div>
            <button class="btn btn-ghost btn-sm" onclick="location.hash='#orders'">View all →</button>
          </div>
          <div class="table-wrap" style="border:none;border-radius:0;">
            <table>
              <thead><tr>
                <th>Order #</th><th>Time</th><th>Items</th><th>Total</th><th>Status</th>
              </tr></thead>
              <tbody>
                ${orders.length === 0
                  ? `<tr><td colspan="5" class="table-empty">No orders yet today.</td></tr>`
                  : orders.map(o => `
                  <tr>
                    <td class="fw-700">#${o.order_number}</td>
                    <td style="color:var(--text-muted)">${new Date(o.created_at).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</td>
                    <td style="color:var(--text-muted)">${o.items ? o.items.length + ' item(s)' : '—'}</td>
                    <td class="fw-700">${sym}${o.total_amount.toFixed(2)}</td>
                    <td>${statusBadge(o.status)}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Top items -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">Top Items</div>
            <span style="font-size:0.72rem;color:var(--text-dim);">All time</span>
          </div>
          <div class="card-body" style="padding:12px 0;">
            ${topItems.length === 0
              ? `<p class="table-empty">No sales data yet.</p>`
              : topItems.map((item, i) => `
              <div style="display:flex;align-items:center;gap:12px;padding:8px 16px;border-bottom:1px solid var(--border);">
                <div style="width:22px;height:22px;border-radius:50%;background:var(--surface-2);display:flex;align-items:center;justify-content:center;font-size:0.72rem;font-weight:800;color:var(--text-dim);">${i + 1}</div>
                <div style="flex:1;overflow:hidden;">
                  <div style="font-size:0.84rem;font-weight:600;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${item.name}</div>
                  <div style="font-size:0.7rem;color:var(--text-dim);">${item.qty_sold} sold</div>
                </div>
                <div style="font-size:0.84rem;font-weight:700;color:var(--green);">${sym}${item.revenue.toFixed(0)}</div>
              </div>`).join('')}
          </div>
        </div>

      </div>
    `;
  },

  _updateKpis(summary) {
    const sym = '₹';
    const r = document.getElementById('kpi-revenue');
    const o = document.getElementById('kpi-orders');
    const a = document.getElementById('kpi-avg');
    if (r) r.textContent = sym + summary.revenue.toFixed(2);
    if (o) o.textContent = summary.orders;
    if (a) a.textContent = sym + summary.avg_value.toFixed(2);
  },

  cleanup() {
    clearInterval(this._interval);
    this._interval = null;
  },
};

// ── Shared helpers ─────────────────────────────────────────
function statusBadge(status) {
  const map = {
    created:         ['badge-blue',   'Created'],
    payment_pending: ['badge-yellow', 'Pending'],
    payment_success: ['badge-green',  'Paid'],
    printed:         ['badge-teal',   'Printed'],
    served:          ['badge-teal',   'Served'],
    completed:       ['badge-gray',   'Completed'],
    cancelled:       ['badge-red',    'Cancelled'],
  };
  const [cls, label] = map[status] || ['badge-gray', status];
  return `<span class="badge ${cls}">${label}</span>`;
}

function openModal(html) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'active-modal';
  overlay.innerHTML = html;
  document.body.appendChild(overlay);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
  overlay.querySelector('.modal-close')?.addEventListener('click', closeModal);
}

function closeModal() {
  document.getElementById('active-modal')?.remove();
}
