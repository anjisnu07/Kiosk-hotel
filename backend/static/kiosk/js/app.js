/* =========================================================
   app.js — SPA Router + Inactivity Timer + Bootstrap
   Load order (in index.html):
     state.js → api.js → components → utils → screens → app.js
   ========================================================= */

// ── Router ────────────────────────────────────────────────
const Router = {
  _routes:          {},
  _current:         null,
  _inactivityTimer: null,
  INACTIVITY_MS:    90 * 1000,   // 90s of no interaction → back to welcome

  register(hash, screen) {
    this._routes[hash] = screen;
  },

  navigate(hash) {
    // Default to welcome if hash is unknown
    if (!this._routes[hash]) {
      hash = '#welcome';
    }

    // Cleanup previous screen
    if (this._current && typeof this._current.cleanup === 'function') {
      this._current.cleanup();
    }

    this._current = this._routes[hash];

    // Fade transition
    const app = document.getElementById('app');
    app.style.opacity = '0';

    setTimeout(() => {
      try {
        this._current.render();
      } catch (err) {
        console.error('[Router] Screen render error:', err);
        app.innerHTML = `<div style="padding:40px;color:var(--danger)">Screen error: ${err.message}</div>`;
      }
      app.style.opacity = '1';
    }, 140);

    // Update hash without triggering hashchange listener loop
    if (location.hash !== hash) {
      history.replaceState(null, '', hash);
    }

    this._resetInactivity(hash);
  },

  _resetInactivity(currentHash) {
    clearTimeout(this._inactivityTimer);
    if (currentHash === '#welcome') return;

    this._inactivityTimer = setTimeout(() => {
      console.info('[Router] Inactivity timeout — returning to welcome');
      AppState.resetSession();
      this.navigate('#welcome');
    }, this.INACTIVITY_MS);
  },

  _touchActivity() {
    if (location.hash && location.hash !== '#welcome') {
      this._resetInactivity(location.hash);
    }
  },
};

// ── Register all screens ──────────────────────────────────
Router.register('#welcome',         WelcomeScreen);
Router.register('#categories',      CategoriesScreen);
Router.register('#items',           ItemsScreen);
Router.register('#item-detail',     ItemDetailScreen);
Router.register('#cart',            CartScreen);
Router.register('#payment',         PaymentScreen);
Router.register('#payment-success', PaymentSuccessScreen);
Router.register('#order-complete',  OrderCompleteScreen);

// ── Handle browser back/forward ───────────────────────────
window.addEventListener('hashchange', () => {
  Router.navigate(location.hash || '#welcome');
});

// ── Reset inactivity on any user interaction ──────────────
['click', 'touchstart', 'touchmove', 'keydown'].forEach(evt => {
  document.addEventListener(evt, () => Router._touchActivity(), { passive: true });
});

// ── Heartbeat — send every 30s to keep device status alive ─
setInterval(() => api.sendHeartbeat(), 30 * 1000);

// ── Bootstrap ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  // Load pub config and menu from backend on startup
  try {
    const menuData = await api.getMenu();
    AppState.menu = menuData;
    if (menuData.pub) {
      AppState.pubConfig = {
        name:            menuData.pub.name,
        tax_percent:     menuData.pub.tax_percent,
        currency_symbol: menuData.pub.currency_symbol || '₹',
      };
    }
  } catch (e) {
    console.warn('[App] Could not pre-fetch menu on startup:', e.message);
    // Non-fatal — menu will be fetched again on Categories screen
  }

  // Navigate to initial screen
  const initial = location.hash || '#welcome';
  Router.navigate(initial);
});
