/* =========================================================
   Screen 1 — Welcome
   ========================================================= */
const WelcomeScreen = {
  render() {
    const pub = AppState.pubConfig;

    document.getElementById('app').innerHTML = `
      <div class="welcome-screen">
        <div class="welcome-bg"></div>
        <div class="welcome-content">
          <div class="pub-logo-ring">🍺</div>
          <h1 class="welcome-pub-name">${pub.name}</h1>
          <p class="welcome-sub">Self-Service Ordering</p>
          <button class="btn-start" id="btn-start">TAP TO START</button>
        </div>
        <p class="welcome-hint">Touch the screen to begin your order</p>
      </div>
    `;

    document.getElementById('btn-start').addEventListener('click', () => {
      Router.navigate('#categories');
    });

    // Pre-fetch menu in background if not already loaded
    if (!AppState.menu) {
      api.getMenu()
        .then(data => {
          AppState.menu = data;
          if (data.pub) {
            AppState.pubConfig = {
              name:            data.pub.name,
              tax_percent:     data.pub.tax_percent,
              currency_symbol: data.pub.currency_symbol || '₹',
            };
          }
        })
        .catch(() => {
          // Silent — will retry when user taps Start
        });
    }
  },

  cleanup() {},
};
