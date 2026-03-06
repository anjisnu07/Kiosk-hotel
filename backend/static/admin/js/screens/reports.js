const ReportsScreen = {
  _tab: 'summary',
  _chart: null,

  render() {
    document.getElementById('admin-content').innerHTML = `
      <div class="screen-header">
        <div>
          <div class="screen-title">Reports & Analytics</div>
          <div class="screen-subtitle">Revenue, order trends, and best-sellers</div>
        </div>
      </div>
      <div class="tabs">
        <button class="tab-btn ${this._tab === 'summary' ? 'active' : ''}" data-tab="summary">Summary</button>
        <button class="tab-btn ${this._tab === 'daily' ? 'active' : ''}" data-tab="daily">Daily Trend</button>
        <button class="tab-btn ${this._tab === 'hourly' ? 'active' : ''}" data-tab="hourly">Hourly Chart</button>
        <button class="tab-btn ${this._tab === 'top' ? 'active' : ''}" data-tab="top">Top Items</button>
      </div>
      <div id="reports-content">
        <div class="loading-state"><div class="spinner"></div>Loading…</div>
      </div>
    `;

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this._tab = btn.dataset.tab;
        if (this._chart) { this._chart.destroy(); this._chart = null; }
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this._renderTab();
      });
    });

    this._renderTab();
  },

  async _renderTab() {
    const el = document.getElementById('reports-content');
    el.innerHTML = `<div class="loading-state"><div class="spinner"></div>Loading…</div>`;

    try {
      if      (this._tab === 'summary') await this._renderSummary(el);
      else if (this._tab === 'daily')   await this._renderDaily(el);
      else if (this._tab === 'hourly')  await this._renderHourly(el);
      else if (this._tab === 'top')     await this._renderTop(el);
    } catch (e) {
      el.innerHTML = `<p style="color:var(--red);padding:20px;">${e.message}</p>`;
    }
  },

  async _renderSummary(el) {
    const [summary, top5] = await Promise.all([adminApi.getSummary(), adminApi.getTopItems(5)]);
    const sym = '₹';
    el.innerHTML = `
      <div class="kpi-grid" style="margin-bottom:24px;">
        <div class="kpi-card green">
          <div class="kpi-icon">💰</div>
          <div class="kpi-value">${sym}${summary.revenue.toFixed(2)}</div>
          <div class="kpi-label">Today's Revenue</div>
        </div>
        <div class="kpi-card blue">
          <div class="kpi-icon">📦</div>
          <div class="kpi-value">${summary.orders}</div>
          <div class="kpi-label">Orders Today</div>
        </div>
        <div class="kpi-card purple">
          <div class="kpi-icon">📊</div>
          <div class="kpi-value">${sym}${summary.avg_value.toFixed(2)}</div>
          <div class="kpi-label">Avg Order Value</div>
        </div>
        <div class="kpi-card gold">
          <div class="kpi-icon">📅</div>
          <div class="kpi-value" style="font-size:0.9rem;">${summary.date}</div>
          <div class="kpi-label">Reporting Date</div>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><div class="card-title">Top 5 Selling Items — All Time</div></div>
        <div class="table-wrap" style="border:none;border-radius:0;">
          <table>
            <thead><tr><th>#</th><th>Item</th><th>Qty Sold</th><th>Revenue</th></tr></thead>
            <tbody>
              ${top5.length === 0
                ? `<tr><td colspan="4" class="table-empty">No sales data yet.</td></tr>`
                : top5.map((item, i) => `
                <tr>
                  <td style="color:var(--text-dim);font-weight:800;">${i + 1}</td>
                  <td class="fw-700">${item.name}</td>
                  <td><span class="badge badge-blue">${item.qty_sold}</span></td>
                  <td class="fw-700" style="color:var(--green)">${sym}${item.revenue.toFixed(2)}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  async _renderDaily(el) {
    const days = await adminApi.getDaily(30);
    const sym  = '₹';
    el.innerHTML = `
      <div style="margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;">
        <div style="font-size:0.84rem;color:var(--text-muted);">Last 30 days · paid orders only</div>
        <div style="font-size:0.84rem;font-weight:700;color:var(--green);">
          Total: ${sym}${days.reduce((s,d)=>s+d.revenue,0).toFixed(2)} · ${days.reduce((s,d)=>s+d.orders,0)} orders
        </div>
      </div>
      ${days.length === 0
        ? `<div class="card"><p class="table-empty">No revenue data yet.</p></div>`
        : `<div class="daily-grid">
            ${days.map(d => `
              <div class="daily-card">
                <div class="daily-date">${new Date(d.date + 'T00:00:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'})}</div>
                <div class="daily-revenue">${sym}${d.revenue.toFixed(2)}</div>
                <div class="daily-orders">${d.orders} order${d.orders !== 1 ? 's' : ''}</div>
              </div>`).join('')}
          </div>`}
    `;
  },

  async _renderHourly(el) {
    const today = new Date().toISOString().split('T')[0];
    const rows  = await adminApi.getHourly(today);

    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">Orders by Hour — Today</div>
          <input class="form-input" type="date" id="hourly-date" value="${today}" style="width:150px;" />
        </div>
        <div class="card-body">
          ${rows.length === 0
            ? `<p class="table-empty">No orders recorded yet today.</p>`
            : `<div class="chart-wrap"><canvas id="hourly-chart"></canvas></div>`}
        </div>
      </div>
    `;

    document.getElementById('hourly-date')?.addEventListener('change', async e => {
      const newRows = await adminApi.getHourly(e.target.value).catch(() => []);
      if (this._chart) { this._chart.destroy(); this._chart = null; }
      this._buildChart(newRows);
    });

    if (rows.length > 0) this._buildChart(rows);
  },

  _buildChart(rows) {
    const ctx = document.getElementById('hourly-chart');
    if (!ctx) return;
    const labels  = Array.from({length: 24}, (_, h) => `${String(h).padStart(2,'0')}:00`);
    const byHour  = Object.fromEntries(rows.map(r => [r.hour, r]));
    const orders  = labels.map((_, h) => byHour[h]?.orders || 0);
    const revenue = labels.map((_, h) => byHour[h]?.revenue || 0);

    this._chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Orders',
            data: orders,
            backgroundColor: 'rgba(59, 130, 246, 0.7)',
            borderColor: '#3b82f6',
            borderWidth: 1,
            borderRadius: 4,
            yAxisID: 'y',
          },
          {
            label: 'Revenue (₹)',
            data: revenue,
            backgroundColor: 'rgba(212, 160, 23, 0.3)',
            borderColor: '#d4a017',
            borderWidth: 2,
            type: 'line',
            tension: 0.3,
            fill: true,
            yAxisID: 'y1',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { labels: { color: '#8b95aa', boxWidth: 12, font: { size: 12 } } },
          tooltip: {
            backgroundColor: '#161b27',
            borderColor: '#2a3245',
            borderWidth: 1,
            titleColor: '#e8eaf0',
            bodyColor: '#8b95aa',
          },
        },
        scales: {
          x:  { ticks: { color: '#4e5a70', font: { size: 10 } }, grid: { color: '#1e2535' } },
          y:  { position: 'left',  ticks: { color: '#4e5a70', font: { size: 10 } }, grid: { color: '#1e2535' }, title: { display: true, text: 'Orders', color: '#4e5a70' } },
          y1: { position: 'right', ticks: { color: '#4e5a70', font: { size: 10 }, callback: v => '₹' + v }, grid: { drawOnChartArea: false }, title: { display: true, text: 'Revenue', color: '#4e5a70' } },
        },
      },
    });
  },

  async _renderTop(el) {
    const items = await adminApi.getTopItems(20);
    const sym   = '₹';
    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">Top 20 Items by Sales Volume — All Time</div>
        </div>
        <div class="table-wrap" style="border:none;border-radius:0;">
          <table>
            <thead><tr><th>#</th><th>Item</th><th>Qty Sold</th><th>Revenue</th><th>Avg / Order</th></tr></thead>
            <tbody>
              ${items.length === 0
                ? `<tr><td colspan="5" class="table-empty">No sales data yet.</td></tr>`
                : items.map((item, i) => `
                <tr>
                  <td style="color:var(--text-dim);font-weight:800;width:40px">${i + 1}</td>
                  <td class="fw-700">${item.name}</td>
                  <td><span class="badge badge-blue">${item.qty_sold}</span></td>
                  <td class="fw-700" style="color:var(--green)">${sym}${item.revenue.toFixed(2)}</td>
                  <td style="color:var(--text-muted)">${sym}${(item.revenue / item.qty_sold).toFixed(2)}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  cleanup() {
    if (this._chart) { this._chart.destroy(); this._chart = null; }
  },
};
