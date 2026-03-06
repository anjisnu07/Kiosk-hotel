const DevicesScreen = {

  async render() {
    document.getElementById('admin-content').innerHTML = `
      <div class="screen-header">
        <div>
          <div class="screen-title">Device Management</div>
          <div class="screen-subtitle">Kiosk terminals registered to your pub</div>
        </div>
        <button class="btn btn-primary" id="btn-register">+ Register Kiosk</button>
      </div>
      <div id="devices-content">
        <div class="loading-state"><div class="spinner"></div>Loading devices…</div>
      </div>
    `;
    document.getElementById('btn-register').addEventListener('click', () => this._openRegisterModal());
    await this._load();
  },

  async _load() {
    const el = document.getElementById('devices-content');
    try {
      const devices = await adminApi.getDevices();
      if (devices.length === 0) {
        el.innerHTML = `
          <div class="card" style="padding:48px;text-align:center;">
            <div style="font-size:2.5rem;margin-bottom:12px;">🖥️</div>
            <div style="font-size:1rem;font-weight:700;color:var(--text);margin-bottom:6px;">No kiosks registered yet</div>
            <div style="font-size:0.84rem;color:var(--text-muted);margin-bottom:20px);">Register your first kiosk to start taking orders.</div>
            <button class="btn btn-primary" onclick="DevicesScreen._openRegisterModal()">+ Register Kiosk</button>
          </div>`;
        return;
      }

      el.innerHTML = `<div class="device-grid">${devices.map(d => this._deviceCard(d)).join('')}</div>`;
    } catch (e) {
      el.innerHTML = `<p style="color:var(--red);padding:20px;">${e.message}</p>`;
    }
  },

  _deviceCard(d) {
    const online = d.status === 'online';
    const lastSeen = d.last_heartbeat
      ? 'Last seen ' + new Date(d.last_heartbeat).toLocaleString('en-IN', {day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})
      : 'Never connected';
    return `
      <div class="device-card">
        <div class="device-card-top">
          <div>
            <div class="device-name">${d.device_name}</div>
            <div class="device-location">${d.location || 'No location set'}</div>
          </div>
          <span class="badge ${online ? 'badge-green' : 'badge-gray'}">
            ${online ? '● Online' : '○ Offline'}
          </span>
        </div>
        <div style="border-top:1px solid var(--border);padding-top:10px;display:flex;align-items:center;justify-content:space-between;">
          <div class="device-meta">${lastSeen}</div>
          <button class="btn btn-danger btn-sm btn-icon" title="Remove device" onclick="DevicesScreen._delete('${d.id}','${d.device_name}')">✕</button>
        </div>
      </div>
    `;
  },

  _openRegisterModal() {
    openModal(`
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">Register New Kiosk</h3>
          <button class="modal-close">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Device Name *</label>
            <input class="form-input" id="dev-name" placeholder="e.g. Kiosk 2 — Bar Area" />
          </div>
          <div class="form-group">
            <label class="form-label">Location</label>
            <input class="form-input" id="dev-loc" placeholder="e.g. Entrance, Bar, Terrace" />
          </div>
          <div id="dev-error" class="form-error" style="display:none;"></div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
          <button class="btn btn-primary" id="dev-save">Register</button>
        </div>
      </div>
    `);

    document.getElementById('dev-save').addEventListener('click', async () => {
      const btn   = document.getElementById('dev-save');
      const errEl = document.getElementById('dev-error');
      const name  = document.getElementById('dev-name').value.trim();
      const loc   = document.getElementById('dev-loc').value.trim();

      if (!name) { errEl.textContent = 'Device name is required.'; errEl.style.display = 'block'; return; }

      btn.disabled = true; btn.textContent = 'Registering…';
      try {
        const device = await adminApi.registerDevice({ device_name: name, location: loc });
        closeModal();
        this._showTokenModal(device);
        await this._load();
      } catch (e) {
        errEl.textContent = e.message; errEl.style.display = 'block';
        btn.disabled = false; btn.textContent = 'Register';
      }
    });
  },

  _showTokenModal(device) {
    openModal(`
      <div class="modal modal-wide">
        <div class="modal-header">
          <h3 class="modal-title">✓ Kiosk Registered</h3>
          <button class="modal-close">✕</button>
        </div>
        <div class="modal-body">
          <div class="token-warning">
            ⚠️ Copy this device token now — it will <strong>never be shown again</strong>.
          </div>
          <div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:6px;">Device Token for <strong>${device.device_name}</strong></div>
          <div class="token-box" id="token-val">${device.device_token}</div>
          <button class="btn btn-secondary btn-sm" onclick="navigator.clipboard.writeText('${device.device_token}').then(()=>Toast.success('Copied!'))">
            📋 Copy Token
          </button>
          <p style="font-size:0.78rem;color:var(--text-muted);margin-top:16px;">
            Paste this in the kiosk browser console to authenticate it:
          </p>
          <div class="token-box" style="color:var(--gold);">localStorage.setItem('device_token', '${device.device_token}')</div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-primary" onclick="closeModal()">Done — I've saved the token</button>
        </div>
      </div>
    `);
  },

  async _delete(id, name) {
    if (!confirm(`Remove kiosk "${name}"? The kiosk will stop working immediately.`)) return;
    try {
      await adminApi.deleteDevice(id);
      Toast.success('Device removed.');
      await this._load();
    } catch (e) { Toast.error(e.message); }
  },

  cleanup() {},
};
