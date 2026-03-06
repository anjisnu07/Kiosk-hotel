/* =========================================================
   Admin API client — cookie-based session (no JWT needed)
   Browser sends session cookie automatically with every req.
   ========================================================= */
const adminApi = {
  BASE: '/api/v1/admin',

  async _fetch(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    let res;
    try {
      res = await fetch(this.BASE + path, { ...options, headers, credentials: 'same-origin' });
    } catch {
      throw new Error('Network error — check your connection.');
    }

    if (res.status === 401) {
      AdminApp.showLogin();
      throw new Error('Session expired. Please log in again.');
    }
    if (res.status === 403) {
      Toast.error('You do not have permission to do that.');
      throw new Error('Forbidden');
    }

    const json = await res.json().catch(() => null);
    if (!json) throw new Error('Invalid server response.');
    if (!json.success) throw new Error(json.error?.message || 'Request failed.');
    return json.data;
  },

  // ── Auth ────────────────────────────────────────────────
  login(email, password) {
    return this._fetch('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  },
  logout() {
    return this._fetch('/auth/logout', { method: 'POST' });
  },
  me() {
    return this._fetch('/auth/me');
  },

  // ── Menu — Categories ───────────────────────────────────
  getCategories() { return this._fetch('/menu/categories'); },
  createCategory(data) {
    return this._fetch('/menu/categories', { method: 'POST', body: JSON.stringify(data) });
  },
  updateCategory(id, data) {
    return this._fetch(`/menu/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },
  deleteCategory(id) {
    return this._fetch(`/menu/categories/${id}`, { method: 'DELETE' });
  },

  // ── Menu — Items ────────────────────────────────────────
  getItems(catId = '') {
    return this._fetch(`/menu/items${catId ? `?category_id=${catId}` : ''}`);
  },
  createItem(data) {
    return this._fetch('/menu/items', { method: 'POST', body: JSON.stringify(data) });
  },
  updateItem(id, data) {
    return this._fetch(`/menu/items/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },
  deleteItem(id) {
    return this._fetch(`/menu/items/${id}`, { method: 'DELETE' });
  },
  toggleAvailability(id) {
    return this._fetch(`/menu/items/${id}/availability`, { method: 'PATCH' });
  },

  // ── Orders ──────────────────────────────────────────────
  getOrders(params = {}) {
    const q = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null))
    ).toString();
    return this._fetch(`/orders${q ? '?' + q : ''}`);
  },
  getOrder(id) { return this._fetch(`/orders/${id}`); },
  updateOrderStatus(id, status) {
    return this._fetch(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
  },

  // ── Reports ─────────────────────────────────────────────
  getSummary()         { return this._fetch('/reports/summary'); },
  getDaily(days = 30)  { return this._fetch(`/reports/daily?days=${days}`); },
  getHourly(date = '') { return this._fetch(`/reports/hourly${date ? '?date=' + date : ''}`); },
  getTopItems(n = 10)  { return this._fetch(`/reports/top-items?limit=${n}`); },

  // ── Devices ─────────────────────────────────────────────
  getDevices()       { return this._fetch('/devices'); },
  registerDevice(d)  { return this._fetch('/devices', { method: 'POST', body: JSON.stringify(d) }); },
  deleteDevice(id)   { return this._fetch(`/devices/${id}`, { method: 'DELETE' }); },
};
