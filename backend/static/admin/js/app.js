/* =========================================================
   AdminApp — router, auth guard, shell orchestration
   ========================================================= */
const SCREENS = {
  dashboard: { title: 'Dashboard',       render: DashboardScreen.render.bind(DashboardScreen),  cleanup: DashboardScreen.cleanup.bind(DashboardScreen) },
  menu:      { title: 'Menu Management', render: MenuScreen.render.bind(MenuScreen),             cleanup: MenuScreen.cleanup.bind(MenuScreen),           adminOnly: true },
  orders:    { title: 'Orders',          render: OrdersScreen.render.bind(OrdersScreen),         cleanup: OrdersScreen.cleanup.bind(OrdersScreen) },
  reports:   { title: 'Reports',         render: ReportsScreen.render.bind(ReportsScreen),       cleanup: ReportsScreen.cleanup.bind(ReportsScreen) },
  devices:   { title: 'Devices',         render: DevicesScreen.render.bind(DevicesScreen),       cleanup: DevicesScreen.cleanup.bind(DevicesScreen),      adminOnly: true },
};

let _currentScreen = null;
let _clockInterval = null;

const AdminApp = {

  async init() {
    // Check if already logged in
    try {
      const user = await adminApi.me();
      AdminState.user = user;
      this._bootShell();
    } catch {
      this.showLogin();
    }
  },

  showLogin() {
    document.getElementById('app-shell').style.display = 'none';
    LoginScreen.render(async (email, password) => {
      const user = await adminApi.login(email, password);
      AdminState.user = user;
      this._bootShell();
    });
  },

  _bootShell() {
    document.getElementById('login-root').innerHTML = '';
    document.getElementById('app-shell').style.display = 'flex';

    const u = AdminState.user;

    // Sidebar meta
    document.getElementById('sb-email').textContent = u.email;
    document.getElementById('sb-role').textContent  = u.role;
    document.getElementById('sb-avatar').textContent = u.email[0].toUpperCase();

    // Role-gated nav items
    document.querySelectorAll('.admin-only').forEach(el => {
      el.style.display = u.role === 'admin' ? '' : 'none';
    });

    // Nav click handler
    document.getElementById('sidebar-nav').addEventListener('click', e => {
      const item = e.target.closest('[data-screen]');
      if (!item) return;
      const screen = item.dataset.screen;
      if (SCREENS[screen]?.adminOnly && u.role !== 'admin') {
        Toast.error('Admin access required.');
        return;
      }
      location.hash = '#' + screen;
    });

    // Logout
    document.getElementById('btn-logout').addEventListener('click', async () => {
      await adminApi.logout().catch(() => {});
      AdminState.user = null;
      this.showLogin();
    });

    // Clock
    this._updateClock();
    _clockInterval = setInterval(() => this._updateClock(), 60000);

    // Route
    window.addEventListener('hashchange', () => this._route());
    this._route();
  },

  _updateClock() {
    const el = document.getElementById('topbar-time');
    if (el) el.textContent = new Date().toLocaleString('en-IN', { weekday:'short', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' });
  },

  _route() {
    const hash   = location.hash.replace('#', '') || 'dashboard';
    const screen = SCREENS[hash] || SCREENS['dashboard'];
    const key    = SCREENS[hash] ? hash : 'dashboard';

    // Role guard
    if (screen.adminOnly && AdminState.user?.role !== 'admin') {
      location.hash = '#dashboard';
      return;
    }

    // Cleanup previous
    if (_currentScreen && SCREENS[_currentScreen]?.cleanup) {
      SCREENS[_currentScreen].cleanup();
    }
    _currentScreen = key;

    // Update active nav
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    document.querySelector(`[data-screen="${key}"]`)?.classList.add('active');

    // Update topbar title
    document.getElementById('topbar-title').textContent = screen.title;

    // Render with fade
    const content = document.getElementById('admin-content');
    content.style.opacity = '0';
    content.style.transition = 'opacity 100ms';
    setTimeout(() => {
      screen.render();
      content.style.opacity = '1';
    }, 80);
  },
};

document.addEventListener('DOMContentLoaded', () => AdminApp.init());
