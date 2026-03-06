# Implementation Plan — Hotel Kiosk Platform

## Approach

Build in this order:
1. **UI First** — All kiosk screens in pure HTML/CSS/JS with hardcoded mock data
2. **Basic Backend** — Flask server, routes, static file serving, no DB yet (in-memory/mock)
3. **Database Layer** — PostgreSQL models, migrations, real data flowing end-to-end
4. **Payment Integration** — Razorpay, QR, webhooks, status polling
5. **Printer Integration** — Local print server, ESC/POS receipt
6. **Admin Dashboard** — Full admin SPA connected to real API
7. **Hardening** — Security, error handling, deployment

Each step has: what to build, exact files to create/edit, acceptance criteria.

---

## STAGE 1 — KIOSK UI (Static, Mock Data) ✅ COMPLETE

> Goal: All 8 kiosk screens fully navigable and visually complete. No backend needed yet.
> All data is hardcoded JS objects. Proves UX before writing a single Flask route.

---

### ✅ Step 1.1 — Project Scaffold

**Create the folder structure:**
```
backend/
  static/
    kiosk/
      index.html
      css/
        main.css
        welcome.css
        categories.css
        items.css
        cart.css
        payment.css
        order-complete.css
      js/
        app.js
        state.js
        api.js
        screens/
          welcome.js
          categories.js
          items.js
          item-detail.js
          cart.js
          payment.js
          payment-success.js
          order-complete.js
        components/
          item-card.js
          cart-row.js
          countdown.js
          error-modal.js
        utils/
          storage.js
          printer.js
      assets/
        placeholder.png
      lib/
        qrcode.min.js
```

**Files to create:**

`static/kiosk/index.html`
- Single HTML shell
- One `<div id="app"></div>` where all screens render
- Load all CSS files in `<head>`
- Load all JS files at bottom of `<body>` in dependency order:
  `state.js` → `api.js` → `storage.js` → all components → all screens → `app.js` last
- No framework, no bundler, no npm — just plain `<script src="">` tags

`static/kiosk/css/main.css`
- CSS custom properties (variables):
  ```css
  :root {
    --pub-color: #1a1a2e;
    --accent: #e94560;
    --text-light: #ffffff;
    --text-dark: #1a1a2e;
    --card-bg: #16213e;
    --success: #4caf50;
    --warning: #ff9800;
    --danger: #f44336;
    --font: 'Segoe UI', sans-serif;
    --border-radius: 16px;
    --transition: 0.2s ease;
  }
  ```
- Reset styles (`* { box-sizing: border-box; margin: 0; padding: 0; }`)
- Base body: `background: var(--pub-color); color: var(--text-light); font-family: var(--font);`
- `#app`: full viewport, overflow hidden
- Screen base class `.screen`: `width: 100vw; height: 100vh; display: none; flex-direction: column;`
- Active screen: `.screen.active { display: flex; }`
- Button base styles (`.btn`, `.btn-primary`, `.btn-danger`, `.btn-ghost`)
- Card base (`.card`)
- Cart badge styles
- Spinner animation (`@keyframes spin`)
- Utility classes (`.text-center`, `.mt-auto`, `.flex`, `.flex-col`, etc.)

`static/kiosk/js/state.js`
```javascript
const AppState = {
  cart: [],
  currentOrder: null,
  currentPayment: null,
  menu: null,        // populated by mock data initially
  pubConfig: {
    name: 'The Crown Pub',
    logo_url: null,
    tax_percent: 18,
    address: '12 Main Street'
  },
  deviceToken: 'mock-device-token-001',
};
```

`static/kiosk/js/api.js`
- `api.getMenu()` — returns mock menu data for now (hardcoded JSON object)
- `api.createOrder(items)` — returns mock order `{id: 'mock-order-1', order_number: '0001', ...}`
- `api.initiatePayment(orderId)` — returns mock `{qr_string: 'upi://pay?pa=test@upi', amount: 0}`
- `api.getPaymentStatus(orderId)` — returns mock `{status: 'pending'}`
- `api.sendHeartbeat()` — no-op for now
- All functions are `async` and return Promises (so the switch to real fetch later is seamless)

Mock menu data structure:
```javascript
const MOCK_MENU = {
  categories: [
    { id: 'cat-1', name: 'Beer', image_url: null, display_order: 1 },
    { id: 'cat-2', name: 'Whiskey', image_url: null, display_order: 2 },
    { id: 'cat-3', name: 'Cocktails', image_url: null, display_order: 3 },
    { id: 'cat-4', name: 'Snacks', image_url: null, display_order: 4 },
  ],
  items: [
    { id: 'item-1', category_id: 'cat-1', name: 'Kingfisher Beer', price: 200, description: 'Chilled 650ml', image_url: null, is_available: true },
    { id: 'item-2', category_id: 'cat-1', name: 'Heineken', price: 280, description: 'Premium 500ml', image_url: null, is_available: true },
    { id: 'item-3', category_id: 'cat-1', name: 'Budweiser', price: 220, description: '650ml bottle', image_url: null, is_available: false },
    { id: 'item-4', category_id: 'cat-2', name: 'Royal Stag', price: 180, description: '60ml peg', image_url: null, is_available: true },
    { id: 'item-5', category_id: 'cat-2', name: 'Jack Daniels', price: 350, description: '60ml peg', image_url: null, is_available: true },
    { id: 'item-6', category_id: 'cat-3', name: 'Mojito', price: 250, description: 'Fresh mint & lime', image_url: null, is_available: true },
    { id: 'item-7', category_id: 'cat-4', name: 'Chicken Wings', price: 320, description: '6 pieces, spicy', image_url: null, is_available: true },
    { id: 'item-8', category_id: 'cat-4', name: 'French Fries', price: 150, description: 'Salted, crispy', image_url: null, is_available: true },
  ]
};
```

`static/kiosk/js/app.js`
- Hash-based router
- Inactivity timer (90s reset)
- On load: call `api.getMenu()` → store in `AppState.menu`
- Map hash → screen render function
- `navigate(hash)`: hide all `.screen` divs, call screen's `render()`, show correct div
- Listen to `window.hashchange`
- On DOM ready: navigate to `#welcome`

**Acceptance criteria for 1.1:**
- `index.html` opens in browser
- No console errors
- Navigates to `#welcome` on load

---

### ✅ Step 1.2 — Welcome Screen

**File:** `static/kiosk/js/screens/welcome.js`
**CSS:** `static/kiosk/css/welcome.css`

**HTML structure** (rendered into `#app` by `welcome.js`):
```html
<div class="screen" id="screen-welcome">
  <div class="welcome-bg"></div>
  <div class="welcome-content">
    <div class="pub-logo-wrap">
      <img id="pub-logo" src="assets/placeholder.png" alt="Pub Logo" />
    </div>
    <h1 id="pub-name">The Crown Pub</h1>
    <p class="welcome-subtitle">Self-Service Ordering</p>
    <button class="btn btn-primary btn-xl pulse" id="btn-start">
      TAP TO START
    </button>
  </div>
  <div class="welcome-footer">
    <span>Touch the screen to begin your order</span>
  </div>
</div>
```

**CSS:**
- Full viewport centered flex column
- `.welcome-bg`: absolute full-size background with CSS gradient animation (`@keyframes gradientShift`)
- `.btn-xl`: large touch-friendly button (min 200px wide, 80px tall, 2rem font)
- `.pulse`: CSS keyframe scale animation (1 → 1.05 → 1, 2s infinite)
- Pub logo: max 120px, circular with border

**JS (`welcome.js`):**
```javascript
function renderWelcome() {
  // Set pub name from AppState.pubConfig
  // Set logo if available
  // Attach click on #btn-start → location.hash = '#categories'
  // Start background menu prefetch if AppState.menu is null
}
```

**Acceptance criteria:**
- Welcome screen shows pub name
- "Tap to Start" button navigates to categories
- Pulse animation plays continuously

---

### ✅ Step 1.3 — Categories Screen

**File:** `static/kiosk/js/screens/categories.js`
**CSS:** `static/kiosk/css/categories.css`

**HTML structure:**
```html
<div class="screen" id="screen-categories">
  <header class="screen-header">
    <button class="btn btn-ghost" id="btn-back-welcome">← Back</button>
    <h2>Our Menu</h2>
    <button class="btn btn-ghost cart-btn" id="btn-cart">
      🛒 <span class="cart-badge" id="cart-count">0</span>
    </button>
  </header>
  <main class="categories-grid" id="categories-grid">
    <!-- category cards injected by JS -->
  </main>
</div>
```

**JS (`categories.js`):**
```javascript
function renderCategories() {
  // Read AppState.menu.categories
  // For each category: create card using itemCard component
  // Inject into #categories-grid
  // Update cart badge count
  // Back button → #welcome
  // Cart button → #cart
  // Category click → store selectedCategoryId in AppState, navigate #items
}
```

**`components/item-card.js`:**
```javascript
function createCategoryCard(cat) {
  // Returns an HTMLElement div with image, name
  // Click handler: AppState.selectedCategoryId = cat.id; navigate('#items')
}
```

**CSS:**
- `.categories-grid`: CSS Grid, `grid-template-columns: repeat(3, 1fr)`, `gap: 20px`, padding
- Category card: image (cover, 180px height) + name centered below
- Hover/active state: scale(1.03), brightness increase
- `.screen-header`: flex row, space-between, fixed height 80px, background slightly darker

**Acceptance criteria:**
- All 4 mock categories shown as cards
- Clicking a category stores its ID and navigates to `#items`
- Cart badge shows correct count

---

### ✅ Step 1.4 — Items Screen

**File:** `static/kiosk/js/screens/items.js`
**CSS:** `static/kiosk/css/items.css`

**HTML structure:**
```html
<div class="screen" id="screen-items">
  <header class="screen-header">
    <button class="btn btn-ghost" id="btn-back-categories">← Back</button>
    <h2 id="category-title">Beer</h2>
    <button class="btn btn-ghost cart-btn" id="btn-cart-items">
      🛒 <span class="cart-badge" id="cart-count-items">0</span>
    </button>
  </header>
  <main class="items-grid" id="items-grid">
    <!-- item cards injected -->
  </main>
</div>
```

**JS (`items.js`):**
```javascript
function renderItems() {
  // Filter AppState.menu.items by AppState.selectedCategoryId
  // Render each item as a card
  // Unavailable items: add .unavailable class, disable Add button
  // "Add" button: addToCart(item), animate button, update badge
  // Item card click (not on Add): AppState.selectedItemId = item.id; navigate #item-detail
}

function addToCart(item) {
  const existing = AppState.cart.find(c => c.id === item.id);
  if (existing) { existing.qty++; }
  else { AppState.cart.push({...item, qty: 1}); }
  updateCartBadges();
}
```

**Item card HTML** (built by `item-card.js`):
```html
<div class="item-card [unavailable?]">
  <img src="{image_url || placeholder}" />
  <div class="item-card-body">
    <h3>{name}</h3>
    <p>{description}</p>
    <div class="item-card-footer">
      <span class="price">₹{price}</span>
      <button class="btn btn-primary btn-add" [disabled if unavailable]>
        {unavailable ? 'Unavailable' : '+ Add'}
      </button>
    </div>
  </div>
</div>
```

**CSS:**
- `.items-grid`: CSS Grid, `repeat(2, 1fr)` or `repeat(3, 1fr)` depending on viewport
- Item card: image top (200px), text body below, footer row with price + button
- `.unavailable`: `opacity: 0.4; filter: grayscale(0.8);`
- "Add" button flash: brief `.btn-flash` class added/removed via JS (green flash animation)

**Acceptance criteria:**
- Items filtered by selected category
- Unavailable item (Budweiser) shown greyed with disabled button
- Adding items updates cart badge
- Clicking item card navigates to `#item-detail`

---

### ✅ Step 1.5 — Item Detail Screen

**File:** `static/kiosk/js/screens/item-detail.js`

**HTML structure:**
```html
<div class="screen" id="screen-item-detail">
  <button class="btn btn-ghost back-overlay" id="btn-back-items">← Back</button>
  <div class="item-detail-image-wrap">
    <img id="detail-image" src="" alt="" />
  </div>
  <div class="item-detail-body">
    <h2 id="detail-name"></h2>
    <p id="detail-description"></p>
    <p class="detail-price" id="detail-price"></p>
    <div class="qty-control">
      <button class="btn btn-ghost qty-btn" id="btn-qty-minus">−</button>
      <span id="qty-display">1</span>
      <button class="btn btn-ghost qty-btn" id="btn-qty-plus">+</button>
    </div>
    <button class="btn btn-primary btn-full" id="btn-add-to-cart">
      Add to Cart — ₹<span id="add-total">0</span>
    </button>
  </div>
</div>
```

**JS (`item-detail.js`):**
```javascript
function renderItemDetail() {
  let qty = 1;
  const item = AppState.menu.items.find(i => i.id === AppState.selectedItemId);
  // Populate DOM fields
  // Minus button: qty-- (min 1), update display + total
  // Plus button: qty++
  // Add to Cart: add item with selected qty to AppState.cart, navigate back to #items
  // "Add total" = item.price * qty, formatted
}
```

**Acceptance criteria:**
- Shows correct item data
- Qty selector works (min 1)
- "Add to Cart" button shows correct total
- Adds correct qty to cart

---

### ✅ Step 1.6 — Cart Screen

**File:** `static/kiosk/js/screens/cart.js`
**CSS:** `static/kiosk/css/cart.css`

**HTML structure:**
```html
<div class="screen" id="screen-cart">
  <header class="screen-header">
    <button class="btn btn-ghost" id="btn-back-from-cart">← Menu</button>
    <h2>Your Order</h2>
    <button class="btn btn-ghost btn-clear" id="btn-clear-cart">Clear</button>
  </header>
  <main class="cart-list" id="cart-list">
    <!-- cart rows injected -->
  </main>
  <footer class="cart-footer">
    <div class="cart-totals">
      <div class="total-row"><span>Subtotal</span><span id="cart-subtotal">₹0</span></div>
      <div class="total-row"><span>GST (18%)</span><span id="cart-tax">₹0</span></div>
      <div class="total-row total-row-final"><span>Total</span><span id="cart-total">₹0</span></div>
    </div>
    <button class="btn btn-primary btn-full" id="btn-proceed-pay" disabled>
      Proceed to Pay
    </button>
  </footer>
</div>
```

**`components/cart-row.js`:** builds each row with qty controls and remove button

**JS (`cart.js`):**
```javascript
function renderCart() {
  // Render all AppState.cart items as rows
  // Each row: thumbnail, name, [-][qty][+], line total, [X]
  // [-] decrements qty (removes item if qty reaches 0)
  // [+] increments qty
  // [X] removes item entirely
  // After every change: recalculate totals, re-render totals section
  // Enable/disable "Proceed to Pay" based on cart.length > 0
  // "Proceed to Pay": calls api.createOrder() → stores result → navigate #payment
  // "Clear": empties AppState.cart, re-render
  // Back button: navigate #categories
}

function calculateTotals() {
  const subtotal = AppState.cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const tax = subtotal * (AppState.pubConfig.tax_percent / 100);
  return { subtotal, tax, total: subtotal + tax };
}
```

**CSS:**
- `.cart-list`: scrollable middle section (`flex: 1; overflow-y: auto`)
- `.cart-footer`: sticky bottom, fixed height, white/light background
- Cart row: flex row, image (48px), name/price column, qty control, remove button
- Totals: clean lined table style
- `.btn-full`: `width: 100%`

**Acceptance criteria:**
- All cart items listed correctly
- Qty changes recalculate totals in real-time
- Removing all items disables Pay button
- "Proceed to Pay" calls `api.createOrder()` and navigates to `#payment`

---

### ✅ Step 1.7 — Payment Screen

**File:** `static/kiosk/js/screens/payment.js`
**CSS:** `static/kiosk/css/payment.css`

**HTML structure:**
```html
<div class="screen" id="screen-payment">
  <header class="screen-header">
    <h2>Pay for Your Order</h2>
  </header>
  <main class="payment-body">
    <div class="payment-summary" id="payment-summary">
      <!-- order items condensed list -->
    </div>
    <div class="payment-amount">
      Total: <strong id="payment-total">₹0</strong>
    </div>
    <div class="qr-container">
      <canvas id="qr-canvas"></canvas>
      <p class="qr-label">Scan with any UPI app</p>
    </div>
    <div class="payment-status">
      <span class="dots-animation">Waiting for payment</span>
    </div>
    <div class="countdown-wrap">
      <span id="countdown-display">5:00</span> remaining
    </div>
  </main>
  <footer>
    <button class="btn btn-ghost" id="btn-cancel-payment">Cancel</button>
  </footer>
</div>
```

**`components/countdown.js`:**
```javascript
function startCountdown(seconds, displayEl, onExpire) {
  let remaining = seconds;
  const interval = setInterval(() => {
    remaining--;
    const m = Math.floor(remaining / 60).toString().padStart(2, '0');
    const s = (remaining % 60).toString().padStart(2, '0');
    displayEl.textContent = `${m}:${s}`;
    if (remaining <= 60) displayEl.classList.add('countdown-red');
    if (remaining <= 0) { clearInterval(interval); onExpire(); }
  }, 1000);
  return interval; // so caller can clearInterval on success
}
```

**JS (`payment.js`):**
```javascript
let pollInterval, countdownInterval;

async function renderPayment() {
  // 1. Render condensed order summary from AppState.currentOrder
  // 2. Call api.initiatePayment(orderId) → get qr_string
  // 3. Render QR using: new QRCode(document.getElementById('qr-canvas'), qr_string)
  // 4. Start countdown (300s) using countdown component
  // 5. Start polling: pollInterval = setInterval(checkPayment, 3000)
  // 6. Cancel button → clearInterval both → navigate #cart
}

async function checkPayment() {
  const result = await api.getPaymentStatus(AppState.currentOrder.id);
  if (result.status === 'payment_success') {
    clearInterval(pollInterval);
    clearInterval(countdownInterval);
    location.hash = '#payment-success';
  } else if (result.status === 'payment_failed') {
    clearInterval(pollInterval);
    clearInterval(countdownInterval);
    showErrorModal('Payment failed. Please try again.');
    location.hash = '#cart';
  }
}
```

> For now `api.getPaymentStatus()` returns mock `{status: 'pending'}` — the screen stays waiting. We'll wire real polling in Stage 4.

**CSS:**
- Centered layout, QR canvas prominent (240×240px minimum)
- Countdown: large monospace font, red when < 60s
- Dots animation: CSS `@keyframes` on `::after` pseudo-element

**Acceptance criteria:**
- Screen renders with mock QR placeholder
- Countdown ticks down from 5:00
- Cancel button navigates back to cart
- Turning red at 60s

---

### ✅ Step 1.8 — Payment Success & Order Complete Screens

**Files:**
- `static/kiosk/js/screens/payment-success.js`
- `static/kiosk/js/screens/order-complete.js`

**Payment Success HTML:**
```html
<div class="screen" id="screen-payment-success">
  <div class="success-wrap">
    <div class="checkmark-circle">✓</div>
    <h1>Payment Successful!</h1>
    <p class="amount-paid">₹<span id="success-amount">0</span></p>
    <p>Order #<strong id="success-order-num"></strong></p>
    <p class="print-msg">
      <span class="spinner"></span> Printing your receipt...
    </p>
  </div>
</div>
```

**JS (`payment-success.js`):**
```javascript
function renderPaymentSuccess() {
  // Populate amount and order number from AppState.currentOrder
  // Call printer.printReceipt(AppState.currentOrder) — no-op for now
  // setTimeout → location.hash = '#order-complete', 3000
}
```

**Order Complete HTML:**
```html
<div class="screen" id="screen-order-complete">
  <div class="complete-wrap">
    <p class="collect-label">Your Order Number</p>
    <div class="order-number-display" id="complete-order-num">0042</div>
    <p class="collect-instruction">Show this number at the counter to collect your order</p>
    <div class="return-bar">
      <div class="return-bar-fill" id="return-bar-fill"></div>
    </div>
    <p class="return-label">Returning to start in <span id="return-countdown">15</span>s</p>
  </div>
  <footer class="pub-footer">
    <span id="footer-pub-name"></span>
  </footer>
</div>
```

**JS (`order-complete.js`):**
```javascript
function renderOrderComplete() {
  // Set order number from AppState.currentOrder.order_number
  // Set pub name in footer
  // Animate return bar fill from 0% to 100% over 15s using CSS transition
  // Countdown from 15 to 0
  // After 15s: resetToWelcome()
}

function resetToWelcome() {
  AppState.cart = [];
  AppState.currentOrder = null;
  AppState.currentPayment = null;
  location.hash = '#welcome';
}
```

**CSS (`order-complete.css`):**
- Order number: `font-size: clamp(5rem, 15vw, 10rem)`, bold, accent color, centered
- Return bar: horizontal progress bar, fills with CSS transition
- Pub footer: subtle, bottom of screen

**Acceptance criteria:**
- Can manually navigate to `#payment-success` and `#order-complete`
- Order number displays correctly (from AppState)
- 15s countdown and auto-return to welcome works
- Full flow works: welcome → categories → items → cart → payment → success → complete → welcome

---

### ✅ Step 1.9 — Inactivity Timer & Error Modal

**`js/app.js` — inactivity timer:**
```javascript
let inactivityTimer;
const INACTIVITY_TIMEOUT = 90 * 1000; // 90 seconds

function resetInactivityTimer() {
  clearTimeout(inactivityTimer);
  if (location.hash !== '#welcome') {
    inactivityTimer = setTimeout(() => {
      resetToWelcome();
      showErrorModal('Session timed out due to inactivity.');
    }, INACTIVITY_TIMEOUT);
  }
}

// Attach to all touch/click/mousemove events
document.addEventListener('click', resetInactivityTimer);
document.addEventListener('touchstart', resetInactivityTimer);
```

**`components/error-modal.js`:**
```javascript
function showErrorModal(message, onClose) {
  // Create overlay div with message and "OK" button
  // Append to body
  // OK button: remove overlay, call onClose if provided
  // Auto-dismiss after 8 seconds
}
```

**Acceptance criteria:**
- Sitting idle on any non-welcome screen for 90s returns to welcome
- Error modal displays and auto-dismisses

---

### ✅ Step 1.10 — Stage 1 Full Flow Test

Walk through the complete happy path manually:
1. Open `index.html` in browser (via `file://` or a simple Python `http.server`)
2. Welcome → Start → Categories → Beer → Items
3. Add 2x Kingfisher, tap Heineken → Item Detail → Add 1
4. Tap cart → Cart Screen shows 3 items, correct totals
5. Proceed to Pay → Payment screen with countdown
6. Manually trigger success: in console run `AppState.currentOrder = {order_number: '0042', total_amount: 944}; location.hash='#payment-success'`
7. Auto-advance to Order Complete
8. Auto-return to Welcome after 15s
9. Sit idle 90s on Categories → returns to Welcome

**Stage 1 complete when all 8 screens render, full flow navigable, all timers work.**

---

## STAGE 2 — BASIC FLASK BACKEND (No DB Yet) ✅ COMPLETE

> Goal: Flask serves the kiosk HTML. All API routes exist and return mock/hardcoded JSON.
> The JS `api.js` is updated to call real `fetch()` instead of returning mock data.

---

### ✅ Step 2.1 — Flask Project Setup

**Files to create:**

`backend/requirements.txt`
```
Flask==3.0.3
Flask-CORS==4.0.1
python-dotenv==1.0.1
gunicorn==21.2.0
```

`backend/.env`
```
FLASK_APP=run.py
FLASK_ENV=development
SECRET_KEY=dev-secret-key-change-in-prod
```

`backend/run.py`
```python
from app import create_app
app = create_app()
if __name__ == '__main__':
    app.run(debug=True, port=5000)
```

`backend/app/__init__.py`
```python
from flask import Flask
from flask_cors import CORS

def create_app():
    app = Flask(__name__, static_folder='../static', static_url_path='/static')
    app.config.from_object('app.config.DevelopmentConfig')
    CORS(app)
    # Register blueprints here (added in later steps)
    return app
```

`backend/app/config.py`
```python
import os
from dotenv import load_dotenv
load_dotenv()

class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'fallback-secret')

class DevelopmentConfig(Config):
    DEBUG = True

class ProductionConfig(Config):
    DEBUG = False
```

**Test:** `python run.py` starts Flask on port 5000 with no errors.

---

### ✅ Step 2.2 — Serve Kiosk & Admin Static Files

`backend/app/__init__.py` — add routes to serve SPAs:
```python
from flask import send_from_directory

@app.route('/kiosk')
@app.route('/kiosk/')
def serve_kiosk():
    return send_from_directory('../static/kiosk', 'index.html')

@app.route('/admin')
@app.route('/admin/')
def serve_admin():
    return send_from_directory('../static/admin', 'index.html')
```

Update `index.html` script/link paths to use `/static/kiosk/...` instead of relative paths.

**Test:** `http://localhost:5000/kiosk` loads the kiosk SPA.

---

### ✅ Step 2.3 — Kiosk Blueprint (Mock Responses)

`backend/app/api/kiosk/__init__.py`
```python
from flask import Blueprint
kiosk_bp = Blueprint('kiosk', __name__, url_prefix='/api/v1/kiosk')
from . import menu, orders, payments, device
```

`backend/app/api/kiosk/menu.py`
```python
from flask import jsonify
from . import kiosk_bp

MOCK_MENU = {
    "categories": [ ... ],  # same mock data as in JS
    "items": [ ... ]
}

@kiosk_bp.route('/menu')
def get_menu():
    return jsonify({"success": True, "data": MOCK_MENU})

@kiosk_bp.route('/menu/categories')
def get_categories():
    return jsonify({"success": True, "data": MOCK_MENU["categories"]})

@kiosk_bp.route('/menu/categories/<cat_id>/items')
def get_items(cat_id):
    items = [i for i in MOCK_MENU["items"] if i["category_id"] == cat_id]
    return jsonify({"success": True, "data": items})
```

`backend/app/api/kiosk/orders.py`
```python
import uuid
from flask import jsonify, request
from . import kiosk_bp

@kiosk_bp.route('/orders', methods=['POST'])
def create_order():
    data = request.get_json()
    # Mock: echo back a fake order
    order = {
        "id": str(uuid.uuid4()),
        "order_number": "0001",
        "status": "created",
        "subtotal": 0,
        "tax_amount": 0,
        "total_amount": 0,
        "items": data.get("items", [])
    }
    return jsonify({"success": True, "data": order}), 201

@kiosk_bp.route('/orders/<order_id>')
def get_order(order_id):
    return jsonify({"success": True, "data": {"id": order_id, "status": "created"}})

@kiosk_bp.route('/orders/<order_id>/cancel', methods=['PATCH'])
def cancel_order(order_id):
    return jsonify({"success": True, "data": {"id": order_id, "status": "cancelled"}})
```

`backend/app/api/kiosk/payments.py`
```python
from flask import jsonify, request
from . import kiosk_bp

@kiosk_bp.route('/payments/initiate', methods=['POST'])
def initiate_payment():
    data = request.get_json()
    return jsonify({"success": True, "data": {
        "gateway_order_id": "mock_gateway_order",
        "qr_string": "upi://pay?pa=test@upi&pn=TestPub&am=100&cu=INR",
        "amount": 100
    }})

@kiosk_bp.route('/payments/<order_id>/status')
def payment_status(order_id):
    # Hardcoded pending for now — will be real in Stage 4
    return jsonify({"success": True, "data": {"status": "payment_pending"}})
```

`backend/app/api/kiosk/device.py`
```python
from flask import jsonify, request
from . import kiosk_bp

@kiosk_bp.route('/device/heartbeat', methods=['POST'])
def heartbeat():
    return jsonify({"success": True})
```

Register blueprint in `create_app()`:
```python
from app.api.kiosk import kiosk_bp
app.register_blueprint(kiosk_bp)
```

---

### ✅ Step 2.4 — Update `api.js` to Use Real fetch

`static/kiosk/js/api.js` — replace mock returns with real fetch calls:

```javascript
const API_BASE = '/api/v1/kiosk';

async function apiFetch(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    'X-Device-Token': AppState.deviceToken,
    ...options.headers
  };
  const res = await fetch(API_BASE + path, { ...options, headers });
  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || 'API error');
  return json.data;
}

const api = {
  getMenu: () => apiFetch('/menu'),
  createOrder: (items) => apiFetch('/orders', {
    method: 'POST',
    body: JSON.stringify({ items })
  }),
  initiatePayment: (orderId) => apiFetch('/payments/initiate', {
    method: 'POST',
    body: JSON.stringify({ order_id: orderId })
  }),
  getPaymentStatus: (orderId) => apiFetch(`/payments/${orderId}/status`),
  cancelOrder: (orderId) => apiFetch(`/orders/${orderId}/cancel`, { method: 'PATCH' }),
  sendHeartbeat: () => apiFetch('/device/heartbeat', { method: 'POST' }),
};
```

**Acceptance criteria for Stage 2:**
- `GET /api/v1/kiosk/menu` returns correct JSON
- `POST /api/v1/kiosk/orders` returns mock order with 201
- Kiosk SPA loads from `http://localhost:5000/kiosk`
- All API calls in browser use real fetch (check Network tab in DevTools)
- No CORS errors

---

### ✅ Step 2.5 — Admin Blueprint (Auth Stub)

`backend/app/api/admin/__init__.py` — Blueprint with prefix `/api/v1/admin`

`backend/app/api/admin/auth.py`
```python
from flask import jsonify, request
from . import admin_bp

@admin_bp.route('/auth/login', methods=['POST'])
def login():
    data = request.get_json()
    # Hardcoded credentials for now
    if data.get('email') == 'admin@pub.com' and data.get('password') == 'admin123':
        return jsonify({"success": True, "data": {
            "access_token": "mock-access-token",
            "refresh_token": "mock-refresh-token",
            "role": "admin"
        }})
    return jsonify({"success": False, "error": {"code": "INVALID_CREDENTIALS", "message": "Invalid email or password"}}), 401
```

**Test:** `POST /api/v1/admin/auth/login` with correct credentials returns mock tokens.

---

## STAGE 3 — DATABASE LAYER ✅ COMPLETE

> Goal: PostgreSQL connected, real models, migrations, all data reads/writes hit DB.
> By end of this stage, the full kiosk flow uses real persistent data.

---

### Step 3.1 — Add DB Dependencies

Add to `requirements.txt`:
```
Flask-SQLAlchemy==3.1.1
Flask-Migrate==4.0.7
psycopg2-binary==2.9.9
Flask-JWT-Extended==4.6.0
bcrypt==4.1.3
```

`backend/.env` — add:
```
DATABASE_URL=postgresql://kiosk_user:kiosk_pass@localhost:5432/kiosk_db
REDIS_URL=redis://localhost:6379/0
JWT_SECRET_KEY=your-jwt-secret-here
```

`backend/app/extensions.py`
```python
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_jwt_extended import JWTManager

db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()
```

`backend/app/config.py` — add:
```python
SQLALCHEMY_DATABASE_URI = os.getenv('DATABASE_URL')
SQLALCHEMY_TRACK_MODIFICATIONS = False
JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY')
JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=15)
JWT_REFRESH_TOKEN_EXPIRES = timedelta(days=30)
```

`backend/app/__init__.py` — init extensions:
```python
from app.extensions import db, migrate, jwt
db.init_app(app)
migrate.init_app(app, db)
jwt.init_app(app)
```

---

### Step 3.2 — Database Models

**`backend/app/models/pub.py`**
```python
import uuid
from app.extensions import db
from datetime import datetime

class Pub(db.Model):
    __tablename__ = 'pubs'
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(200), nullable=False)
    address = db.Column(db.Text)
    phone = db.Column(db.String(20))
    logo_url = db.Column(db.Text)
    tax_percent = db.Column(db.Numeric(5, 2), default=18.0)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    categories = db.relationship('MenuCategory', backref='pub', lazy=True)
    kiosks = db.relationship('Kiosk', backref='pub', lazy=True)
```

**`backend/app/models/kiosk.py`**
```python
class Kiosk(db.Model):
    __tablename__ = 'kiosks'
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    pub_id = db.Column(db.String(36), db.ForeignKey('pubs.id'), nullable=False)
    device_name = db.Column(db.String(100), nullable=False)
    device_token = db.Column(db.Text, nullable=False, unique=True)
    status = db.Column(db.String(20), default='offline')
    last_heartbeat = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
```

**`backend/app/models/menu.py`**
```python
class MenuCategory(db.Model):
    __tablename__ = 'menu_categories'
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    pub_id = db.Column(db.String(36), db.ForeignKey('pubs.id'), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    display_order = db.Column(db.Integer, default=0)
    is_active = db.Column(db.Boolean, default=True)
    image_url = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    items = db.relationship('MenuItem', backref='category', lazy=True)

class MenuItem(db.Model):
    __tablename__ = 'menu_items'
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    category_id = db.Column(db.String(36), db.ForeignKey('menu_categories.id'), nullable=False)
    pub_id = db.Column(db.String(36), db.ForeignKey('pubs.id'), nullable=False)
    name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    price = db.Column(db.Numeric(10, 2), nullable=False)
    image_url = db.Column(db.Text)
    is_available = db.Column(db.Boolean, default=True)
    is_active = db.Column(db.Boolean, default=True)
    display_order = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
```

**`backend/app/models/order.py`**
```python
class Order(db.Model):
    __tablename__ = 'orders'
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    order_number = db.Column(db.String(20), nullable=False)
    pub_id = db.Column(db.String(36), db.ForeignKey('pubs.id'), nullable=False)
    kiosk_id = db.Column(db.String(36), db.ForeignKey('kiosks.id'), nullable=False)
    status = db.Column(db.String(30), default='created')
    subtotal = db.Column(db.Numeric(10, 2), nullable=False)
    tax_amount = db.Column(db.Numeric(10, 2), nullable=False)
    total_amount = db.Column(db.Numeric(10, 2), nullable=False)
    payment_method = db.Column(db.String(50))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    items = db.relationship('OrderItem', backref='order', lazy=True)

class OrderItem(db.Model):
    __tablename__ = 'order_items'
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    order_id = db.Column(db.String(36), db.ForeignKey('orders.id'), nullable=False)
    menu_item_id = db.Column(db.String(36), db.ForeignKey('menu_items.id'), nullable=False)
    item_name = db.Column(db.String(200), nullable=False)   # snapshot
    unit_price = db.Column(db.Numeric(10, 2), nullable=False)  # snapshot
    quantity = db.Column(db.Integer, nullable=False)
    subtotal = db.Column(db.Numeric(10, 2), nullable=False)
```

**`backend/app/models/payment.py`**
```python
class Payment(db.Model):
    __tablename__ = 'payments'
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    order_id = db.Column(db.String(36), db.ForeignKey('orders.id'), nullable=False, unique=True)
    gateway_order_id = db.Column(db.String(100))
    gateway_payment_id = db.Column(db.String(100))
    gateway_signature = db.Column(db.Text)
    amount = db.Column(db.Numeric(10, 2), nullable=False)
    currency = db.Column(db.String(10), default='INR')
    status = db.Column(db.String(20), default='pending')
    method = db.Column(db.String(50))
    paid_at = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    order = db.relationship('Order', backref=db.backref('payment', uselist=False))
```

**`backend/app/models/admin_user.py`**
```python
class AdminUser(db.Model):
    __tablename__ = 'admin_users'
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    pub_id = db.Column(db.String(36), db.ForeignKey('pubs.id'), nullable=True)
    email = db.Column(db.String(200), unique=True, nullable=False)
    password = db.Column(db.Text, nullable=False)
    role = db.Column(db.String(20), default='manager')
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
```

Import all models in `app/__init__.py` so Flask-Migrate detects them:
```python
from app.models import pub, kiosk, menu, order, payment, admin_user
```

---

### Step 3.3 — Run Migrations

```bash
cd backend
flask db init         # creates migrations/ folder
flask db migrate -m "initial schema"
flask db upgrade      # creates all tables in PostgreSQL
```

Verify tables exist:
```bash
psql kiosk_db -c "\dt"
```

---

### Step 3.4 — Seed Script

`backend/seed.py` — creates test data:
```python
from app import create_app
from app.extensions import db
from app.models.pub import Pub
from app.models.kiosk import Kiosk
from app.models.menu import MenuCategory, MenuItem
from app.models.admin_user import AdminUser
import bcrypt, secrets

app = create_app()
with app.app_context():
    # Create pub
    pub = Pub(name='The Crown Pub', address='12 Main Street', tax_percent=18.0)
    db.session.add(pub)
    db.session.flush()

    # Create kiosk
    token = secrets.token_hex(32)
    kiosk = Kiosk(pub_id=pub.id, device_name='Kiosk 1', device_token=token)
    db.session.add(kiosk)

    # Create categories + items
    beer = MenuCategory(pub_id=pub.id, name='Beer', display_order=1)
    db.session.add(beer)
    db.session.flush()

    db.session.add(MenuItem(category_id=beer.id, pub_id=pub.id, name='Kingfisher', price=200, is_available=True))
    db.session.add(MenuItem(category_id=beer.id, pub_id=pub.id, name='Heineken', price=280, is_available=True))
    # ... more items

    # Create admin user
    hashed = bcrypt.hashpw(b'admin123', bcrypt.gensalt()).decode()
    admin = AdminUser(pub_id=pub.id, email='admin@pub.com', password=hashed, role='admin')
    db.session.add(admin)

    db.session.commit()
    print(f"Seed complete. Device token: {token}")
```

Run: `python seed.py`

---

### Step 3.5 — Service Layer

**`backend/app/services/order_service.py`**
```python
from app.extensions import db
from app.models.menu import MenuItem
from app.models.order import Order, OrderItem
from app.models.pub import Pub

def create_order(kiosk_id, pub_id, raw_items):
    # 1. Load and validate all items
    item_ids = [i['id'] for i in raw_items]
    db_items = MenuItem.query.filter(
        MenuItem.id.in_(item_ids),
        MenuItem.pub_id == pub_id,
        MenuItem.is_active == True
    ).all()

    if len(db_items) != len(item_ids):
        raise ValueError("One or more items not found")

    unavailable = [i.name for i in db_items if not i.is_available]
    if unavailable:
        raise ValueError(f"Unavailable items: {', '.join(unavailable)}")

    item_map = {i.id: i for i in db_items}
    qty_map = {i['id']: i['qty'] for i in raw_items}

    # 2. Calculate totals
    subtotal = sum(float(item_map[id].price) * qty_map[id] for id in item_ids)
    pub = Pub.query.get(pub_id)
    tax_rate = float(pub.tax_percent) / 100
    tax_amount = round(subtotal * tax_rate, 2)
    total_amount = round(subtotal + tax_amount, 2)

    # 3. Generate order number
    count = Order.query.filter_by(pub_id=pub_id).count()
    order_number = str(count + 1).zfill(4)

    # 4. Create order
    order = Order(
        pub_id=pub_id,
        kiosk_id=kiosk_id,
        order_number=order_number,
        status='created',
        subtotal=subtotal,
        tax_amount=tax_amount,
        total_amount=total_amount
    )
    db.session.add(order)
    db.session.flush()

    # 5. Create order items (snapshotted)
    for id in item_ids:
        item = item_map[id]
        qty = qty_map[id]
        db.session.add(OrderItem(
            order_id=order.id,
            menu_item_id=id,
            item_name=item.name,
            unit_price=float(item.price),
            quantity=qty,
            subtotal=float(item.price) * qty
        ))

    db.session.commit()
    return order
```

**`backend/app/services/device_service.py`**
```python
from datetime import datetime, timedelta
from app.extensions import db
from app.models.kiosk import Kiosk

def record_heartbeat(kiosk_id):
    kiosk = Kiosk.query.get(kiosk_id)
    if kiosk:
        kiosk.last_heartbeat = datetime.utcnow()
        kiosk.status = 'online'
        db.session.commit()

def get_device_status(kiosk_id):
    kiosk = Kiosk.query.get(kiosk_id)
    if not kiosk:
        return 'unknown'
    if not kiosk.last_heartbeat:
        return 'offline'
    if datetime.utcnow() - kiosk.last_heartbeat > timedelta(seconds=60):
        return 'offline'
    return 'online'
```

---

### Step 3.6 — Wire Kiosk Routes to Real DB

Replace mock returns in `api/kiosk/menu.py`, `orders.py`, `device.py` with real DB queries via service layer.

Add device token auth decorator in `app/utils/auth.py`:
```python
from functools import wraps
from flask import request, jsonify
from app.models.kiosk import Kiosk

def device_token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('X-Device-Token')
        if not token:
            return jsonify({"success": False, "error": {"code": "NO_TOKEN", "message": "Device token required"}}), 401
        kiosk = Kiosk.query.filter_by(device_token=token).first()
        if not kiosk:
            return jsonify({"success": False, "error": {"code": "INVALID_TOKEN", "message": "Invalid device token"}}), 401
        request.kiosk = kiosk
        return f(*args, **kwargs)
    return decorated
```

Apply `@device_token_required` to all kiosk routes.

Update `static/kiosk/js/storage.js`:
```javascript
// On first run, device token must be set manually or loaded from config endpoint
function getDeviceToken() {
  return localStorage.getItem('device_token') || 'fallback-for-dev';
}
```

---

### Step 3.7 — Admin Auth with Real JWT

`backend/app/api/admin/auth.py` — replace mock with real:
```python
from flask import jsonify, request
from flask_jwt_extended import create_access_token, create_refresh_token, jwt_required, get_jwt_identity
from app.models.admin_user import AdminUser
import bcrypt

@admin_bp.route('/auth/login', methods=['POST'])
def login():
    data = request.get_json()
    user = AdminUser.query.filter_by(email=data.get('email'), is_active=True).first()
    if not user or not bcrypt.checkpw(data.get('password', '').encode(), user.password.encode()):
        return jsonify({"success": False, "error": {"code": "INVALID_CREDENTIALS", "message": "Invalid credentials"}}), 401

    access_token = create_access_token(identity={'id': user.id, 'role': user.role, 'pub_id': user.pub_id})
    refresh_token = create_refresh_token(identity={'id': user.id, 'role': user.role, 'pub_id': user.pub_id})
    return jsonify({"success": True, "data": {"access_token": access_token, "refresh_token": refresh_token, "role": user.role}})

@admin_bp.route('/auth/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    identity = get_jwt_identity()
    access_token = create_access_token(identity=identity)
    return jsonify({"success": True, "data": {"access_token": access_token}})
```

---

### Step 3.8 — Admin Menu CRUD Routes (DB-backed)

`backend/app/api/admin/menu.py`
- `GET /admin/menu/categories` — return all categories for admin's pub
- `POST /admin/menu/categories` — create category (with optional image upload via `werkzeug.utils.secure_filename`)
- `PUT /admin/menu/categories/<id>` — update
- `DELETE /admin/menu/categories/<id>` — set `is_active=False`
- Same pattern for menu items
- `PATCH /admin/menu/items/<id>/availability` — toggle `is_available`
- Image upload: save to `static/uploads/`, return URL path

All routes protected with `@jwt_required()`.

---

### Step 3.9 — Admin Orders + Reports Routes

`backend/app/api/admin/orders.py`
- `GET /admin/orders` — paginated, filterable by `status`, `date`, `kiosk_id`
- `GET /admin/orders/<id>` — order detail with items
- `PATCH /admin/orders/<id>/status` — update status

`backend/app/api/admin/reports.py`
```python
from sqlalchemy import func, cast, Date

@admin_bp.route('/reports/daily')
@jwt_required()
def daily_report():
    # SELECT date, SUM(total_amount), COUNT(*) FROM orders
    # WHERE pub_id=? AND status != 'cancelled' AND date=?
    # GROUP BY date

@admin_bp.route('/reports/hourly')
@jwt_required()
def hourly_report():
    # SELECT EXTRACT(HOUR FROM created_at), COUNT(*) FROM orders
    # WHERE pub_id=? AND date=? GROUP BY hour

@admin_bp.route('/reports/top-items')
@jwt_required()
def top_items():
    # SELECT item_name, SUM(quantity), SUM(subtotal) FROM order_items
    # JOIN orders ON ... WHERE pub_id=? AND date range
    # GROUP BY item_name ORDER BY SUM(quantity) DESC LIMIT 10
```

---

### Step 3.10 — Stage 3 Full DB Test

1. Run `seed.py` → verify data in DB
2. Set kiosk `localStorage.setItem('device_token', '<token from seed>')` in browser console
3. Open kiosk at `localhost:5000/kiosk` → menu loads from DB
4. Complete full order flow → check `orders` and `order_items` tables have new rows
5. Test admin login at `localhost:5000/admin` → returns real JWT
6. `GET /api/v1/admin/orders` with JWT → returns real orders

**Stage 3 complete when all data reads/writes use PostgreSQL.**

---

## STAGE 4 — PAYMENT INTEGRATION

> Goal: Real Razorpay UPI payments working end-to-end, including webhook confirmation.

---

### Step 4.1 — Razorpay Setup

1. Create Razorpay account at `razorpay.com`
2. Enable Test Mode
3. Get `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`
4. Set webhook secret in Razorpay dashboard
5. Add to `.env`:
   ```
   RAZORPAY_KEY_ID=rzp_test_xxxx
   RAZORPAY_KEY_SECRET=xxxx
   RAZORPAY_WEBHOOK_SECRET=xxxx
   ```
6. Add to `requirements.txt`: `razorpay==1.4.1`

---

### Step 4.2 — Payment Service

`backend/app/services/payment_service.py`
```python
import razorpay, hmac, hashlib
from datetime import datetime
from flask import current_app
from app.extensions import db
from app.models.order import Order
from app.models.payment import Payment

def initiate_payment(order_id):
    order = Order.query.get_or_404(order_id)
    if order.status != 'created':
        raise ValueError("Order is not in created state")

    client = razorpay.Client(
        auth=(current_app.config['RAZORPAY_KEY_ID'], current_app.config['RAZORPAY_KEY_SECRET'])
    )

    amount_paise = int(float(order.total_amount) * 100)  # Razorpay uses paise
    rz_order = client.order.create({
        "amount": amount_paise,
        "currency": "INR",
        "receipt": order.order_number,
        "payment_capture": 1
    })

    # Build UPI QR string
    qr_string = (
        f"upi://pay?pa={current_app.config['UPI_VPA']}"
        f"&pn={order.pub.name}"
        f"&am={float(order.total_amount):.2f}"
        f"&cu=INR"
        f"&tn=Order%23{order.order_number}"
    )

    # Save payment record
    payment = Payment(
        order_id=order.id,
        gateway_order_id=rz_order['id'],
        amount=float(order.total_amount),
        currency='INR',
        status='pending'
    )
    db.session.add(payment)
    order.status = 'payment_pending'
    db.session.commit()

    return {
        "gateway_order_id": rz_order['id'],
        "qr_string": qr_string,
        "amount": float(order.total_amount)
    }

def handle_webhook(payload, signature):
    secret = current_app.config['RAZORPAY_WEBHOOK_SECRET']
    # Verify HMAC
    expected = hmac.new(secret.encode(), payload, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, signature):
        return False, "Invalid signature"

    import json
    data = json.loads(payload)
    event = data.get('event')

    if event == 'payment.captured':
        entity = data['payload']['payment']['entity']
        gateway_order_id = entity['order_id']
        gateway_payment_id = entity['id']

        payment = Payment.query.filter_by(gateway_order_id=gateway_order_id).first()
        if payment and payment.status != 'success':  # idempotency check
            payment.status = 'success'
            payment.gateway_payment_id = gateway_payment_id
            payment.method = entity.get('method', 'upi')
            payment.paid_at = datetime.utcnow()
            payment.order.status = 'payment_success'
            db.session.commit()

    elif event == 'payment.failed':
        entity = data['payload']['payment']['entity']
        gateway_order_id = entity['order_id']
        payment = Payment.query.filter_by(gateway_order_id=gateway_order_id).first()
        if payment:
            payment.status = 'failed'
            payment.order.status = 'payment_failed'
            db.session.commit()

    return True, "OK"
```

---

### Step 4.3 — Payment Routes (Flask)

`backend/app/api/kiosk/payments.py` — replace mock with real:
```python
from app.services.payment_service import initiate_payment
from app.models.order import Order

@kiosk_bp.route('/payments/initiate', methods=['POST'])
@device_token_required
def initiate():
    data = request.get_json()
    result = initiate_payment(data['order_id'])
    return jsonify({"success": True, "data": result})

@kiosk_bp.route('/payments/<order_id>/status')
@device_token_required
def payment_status(order_id):
    order = Order.query.get_or_404(order_id)
    return jsonify({"success": True, "data": {"status": order.status}})
```

`backend/app/api/webhooks/payment.py`:
```python
from flask import request, jsonify
from app.services.payment_service import handle_webhook

@webhooks_bp.route('/payment', methods=['POST'])
def payment_webhook():
    payload = request.get_data()  # raw bytes for HMAC
    signature = request.headers.get('X-Razorpay-Signature', '')
    success, msg = handle_webhook(payload, signature)
    if not success:
        return jsonify({"error": msg}), 400
    return jsonify({"status": "ok"})
```

---

### Step 4.4 — Update JS Payment Screen

`static/kiosk/js/screens/payment.js` — wire real QR rendering:
```javascript
async function renderPayment() {
  const orderId = AppState.currentOrder.id;

  // Initiate payment → get QR string
  const paymentData = await api.initiatePayment(orderId);
  AppState.currentPayment = paymentData;

  // Render QR code
  const canvas = document.getElementById('qr-canvas');
  QRCode.toCanvas(canvas, paymentData.qr_string, { width: 280, margin: 2 }, (err) => {
    if (err) console.error('QR error:', err);
  });

  // Show total
  document.getElementById('payment-total').textContent = `₹${paymentData.amount.toFixed(2)}`;

  // Start countdown + polling (code from Step 1.7 — no changes needed)
  startCountdown(300, document.getElementById('countdown-display'), onPaymentTimeout);
  pollInterval = setInterval(checkPayment, 3000);
}
```

**Test with Razorpay test UPI:** Use Razorpay test credentials, scan QR with Razorpay test UPI app simulator or trigger via Razorpay dashboard.

---

### Step 4.5 — Receipt Data on Order Fetch

`backend/app/api/kiosk/orders.py` — `GET /orders/<id>` returns receipt_data:
```python
@kiosk_bp.route('/orders/<order_id>')
@device_token_required
def get_order(order_id):
    order = Order.query.get_or_404(order_id)
    data = {
        "id": order.id,
        "order_number": order.order_number,
        "status": order.status,
        "total_amount": float(order.total_amount),
        "receipt_data": {
            "pub_name": order.pub.name,
            "order_number": order.order_number,
            "items": [{"name": i.item_name, "qty": i.quantity, "subtotal": float(i.subtotal)} for i in order.items],
            "subtotal": float(order.subtotal),
            "tax": float(order.tax_amount),
            "total": float(order.total_amount),
            "method": order.payment_method or "upi"
        }
    }
    return jsonify({"success": True, "data": data})
```

**Stage 4 complete when:**
- Razorpay test payment triggers webhook
- Order status updates to `payment_success` in DB
- JS polling detects success, advances to payment-success screen

---

## STAGE 5 — PRINTER INTEGRATION

> Goal: After payment success, receipt automatically prints on thermal printer.

---

### Step 5.1 — Install ESC/POS Library

```bash
pip install python-escpos==3.1
```

Add to `requirements.txt`: `python-escpos==3.1`

---

### Step 5.2 — Print Server

`backend/print_server.py`:
```python
from flask import Flask, request, jsonify
from escpos.printer import Usb
import datetime

app = Flask(__name__)

# Epson TM-T20 USB IDs — change for your printer model
VENDOR_ID = 0x04b8
PRODUCT_ID = 0x0202

@app.route('/print', methods=['POST'])
def print_receipt():
    data = request.get_json()
    try:
        p = Usb(VENDOR_ID, PRODUCT_ID)

        p.set(align='center', bold=True, height=2, width=2)
        p.text(f"{data['pub_name']}\n")

        p.set(align='center', bold=False, height=1, width=1)
        p.text('================================\n')
        p.text(f"Order #{data['order_number']}\n")
        p.text(f"{datetime.datetime.now().strftime('%d/%m/%Y  %H:%M')}\n")
        p.text('--------------------------------\n')

        p.set(align='left')
        p.text(f"{'Item':<22}{'Qty':>4}{'Amount':>8}\n")
        p.text('--------------------------------\n')
        for item in data['items']:
            name = item['name'][:21]
            p.text(f"{name:<22}{item['qty']:>4}{item['subtotal']:>8.2f}\n")

        p.text('--------------------------------\n')
        p.text(f"{'Subtotal':<26}{data['subtotal']:>8.2f}\n")
        p.text(f"{'Tax':<26}{data['tax']:>8.2f}\n")

        p.set(bold=True)
        p.text(f"{'TOTAL':<26}{data['total']:>8.2f}\n")
        p.set(bold=False)

        p.text('--------------------------------\n')
        p.text(f"Payment: {data['method'].upper()}\n")
        p.set(align='center')
        p.text('\nThank you!\nCollect at the counter.\n\n')
        p.cut()

        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/status')
def status():
    return jsonify({"online": True})

if __name__ == '__main__':
    app.run(host='127.0.0.1', port=6789, debug=False)
```

Run on kiosk machine: `python print_server.py`

---

### Step 5.3 — Wire JS to Print Server

`static/kiosk/js/utils/printer.js`:
```javascript
async function printReceipt(receiptData) {
  try {
    const res = await fetch('http://localhost:6789/print', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(receiptData)
    });
    const result = await res.json();
    if (!result.success) {
      console.warn('Print failed:', result.error);
      return false;
    }
    return true;
  } catch (e) {
    console.warn('Printer offline or unreachable:', e.message);
    return false;
  }
}

// Check if print server is up (called on kiosk startup)
async function checkPrinter() {
  try {
    await fetch('http://localhost:6789/status');
    return true;
  } catch {
    return false;
  }
}
```

Update `payment-success.js`:
```javascript
async function renderPaymentSuccess() {
  // Fetch receipt data from backend
  const orderData = await api.getOrder(AppState.currentOrder.id);

  const printed = await printer.printReceipt(orderData.receipt_data);
  if (!printed) {
    document.getElementById('print-msg').textContent =
      `Receipt print failed — show Order #${orderData.order_number} at counter`;
  }

  // Update order status to 'printed'
  // (optional: send PATCH to backend)

  setTimeout(() => location.hash = '#order-complete', 3000);
}
```

**Stage 5 complete when:** Payment success → receipt prints automatically → order-complete screen shows.

---

## STAGE 6 — ADMIN DASHBOARD UI ✅ COMPLETE

> Goal: Fully functional admin SPA connected to real API.

---

### Step 6.1 — Admin SPA Shell

`static/admin/index.html`:
- Two-column layout: fixed sidebar (220px) + main content area
- Sidebar: logo, nav links (Dashboard, Menu, Orders, Reports, Devices, Logout)
- Main: `<div id="admin-content">` where screens render
- Hash router (same pattern as kiosk)
- Auth guard: on every navigation, check `localStorage.getItem('admin_token')` — if absent, render login

---

### Step 6.2 — Admin Login Screen

`static/admin/js/screens/login.js`:
```javascript
async function renderLogin() {
  // Render login form HTML into #admin-content
  // On submit: POST /api/v1/admin/auth/login
  // On success: store tokens, navigate #dashboard
  // On failure: show error message below form
}
```

`static/admin/js/api.js`:
```javascript
const ADMIN_API = '/api/v1/admin';

async function adminFetch(path, options = {}) {
  const token = localStorage.getItem('admin_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers
  };
  const res = await fetch(ADMIN_API + path, { ...options, headers });

  // Handle 401: try refresh or redirect to login
  if (res.status === 401) {
    const refreshed = await tryRefresh();
    if (!refreshed) { location.hash = '#login'; return; }
    return adminFetch(path, options); // retry with new token
  }

  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || 'API error');
  return json.data;
}
```

---

### Step 6.3 — Dashboard Home

`static/admin/js/screens/dashboard.js`:
- Fetch from `/reports/daily?date=today`
- Render 4 KPI cards: Revenue | Orders | Active Kiosks | Top Item
- Cards use CSS grid, colored border-left per card type

---

### Step 6.4 — Menu Management

`static/admin/js/screens/menu-categories.js`:
- Table with columns: Name | Order | Status | Actions
- "Add" button → modal with form (name, display_order, image file input)
- Edit button → same modal pre-filled
- Delete button → confirm dialog → soft delete
- Toggle switch for `is_active`

`static/admin/js/screens/menu-items.js`:
- Category filter dropdown at top
- Table: Thumbnail | Name | Price | Category | Available | Actions
- "Add Item" modal: name, description, price, category, image upload, availability checkbox
- Image upload: `multipart/form-data` POST to `/admin/menu/items`
- Inline toggle for `is_available` (PATCH to `/admin/menu/items/<id>/availability`)

---

### Step 6.5 — Live Orders

`static/admin/js/screens/orders.js`:
- Filter bar: status `<select>`, date `<input type=date>`, kiosk `<select>`
- Table: Order # | Time | Items | Total | Status | Actions
- Auto-refresh using `setInterval(loadOrders, 10000)`
- Row click → modal with full order detail (item list, timestamps, payment method)
- Status dropdown per row → PATCH to update

---

### Step 6.6 — Reports

`static/admin/js/screens/reports.js`:
- Three tab buttons (Daily | Hourly | Top Items)
- Tab click → hide/show relevant section + load data
- Hourly: Chart.js bar chart
  ```javascript
  new Chart(ctx, {
    type: 'bar',
    data: { labels: hours, datasets: [{ label: 'Orders', data: counts }] }
  });
  ```
- Daily: cards with revenue, count, avg value
- Top Items: sortable table

---

### Step 6.7 — Device Management

`static/admin/js/screens/devices.js`:
- Table: Name | Status (colored badge) | Last Heartbeat | Actions
- "Register New Kiosk" → modal form → POST → show returned `device_token` once in result modal with copy button
- Status badge: green=online, grey=offline, red=error

---

### Step 6.8 — Stage 6 Acceptance

- Admin can log in
- Admin can add/edit/delete menu categories and items
- Admin can toggle item availability
- Admin can view all orders and update status
- Admin can see daily revenue, hourly chart, top items
- Admin can see kiosk online/offline status
- Logout clears tokens, redirects to login

---

## STAGE 7 — HARDENING & DEPLOYMENT

> Goal: Production-ready. Secure, stable, deployable.

---

### Step 7.1 — Security Hardening

- [ ] Move all secrets to `.env`, verify no hardcoded credentials anywhere
- [ ] Add `@jwt_required()` to every admin route — verify no route is accidentally public
- [ ] Add `@device_token_required` to every kiosk route
- [ ] Add input validation in all POST/PUT routes (check required fields, types, lengths)
- [ ] File upload validation: check MIME type with `python-magic`, reject non-images, max 5MB
- [ ] Add Nginx `limit_req_zone` for `/api/v1/kiosk/orders` and `/api/v1/kiosk/payments`
- [ ] Set Flask `SESSION_COOKIE_SECURE=True`, `SESSION_COOKIE_HTTPONLY=True`
- [ ] Verify Razorpay webhook signature is checked BEFORE any DB write

### Step 7.2 — Error Handling Completeness

- [ ] Every kiosk API route has try/except → returns `{"success": false, "error": {...}}`
- [ ] JS `apiFetch` wrapper catches network errors → calls `showErrorModal`
- [ ] Payment timeout path: JS cancels order + shows message
- [ ] Printer error: JS catches failed fetch to print server → shows order number fallback
- [ ] If menu fails to load: show retry button

### Step 7.3 — Docker Setup

`backend/Dockerfile`:
```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 5000
CMD ["gunicorn", "-w", "4", "-b", "0.0.0.0:5000", "run:app"]
```

`docker-compose.yml`:
```yaml
version: '3.8'
services:
  backend:
    build: ./backend
    ports: ["5000:5000"]
    env_file: ./backend/.env
    depends_on: [db, redis]

  db:
    image: postgres:15
    environment:
      POSTGRES_DB: kiosk_db
      POSTGRES_USER: kiosk_user
      POSTGRES_PASSWORD: kiosk_pass
    volumes: [postgres_data:/var/lib/postgresql/data]

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]

volumes:
  postgres_data:
```

### Step 7.4 — Nginx Configuration

`nginx/nginx.conf`:
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # Rate limiting for sensitive endpoints
    limit_req_zone $binary_remote_addr zone=orders:10m rate=10r/m;

    location /api/v1/kiosk/orders {
        limit_req zone=orders burst=5;
        proxy_pass http://localhost:5000;
    }

    location / {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### Step 7.5 — Deployment Steps

```bash
# On server:
git clone <repo>
cd hotel-kiosk
cp backend/.env.example backend/.env
# Edit .env with production values

docker-compose up -d
docker-compose exec backend flask db upgrade
docker-compose exec backend python seed.py

# SSL
certbot --nginx -d yourdomain.com
```

### Step 7.6 — Kiosk Machine Setup

```bat
REM Windows batch script to launch kiosk
"C:\Program Files\Google\Chrome\Application\chrome.exe" ^
  --kiosk ^
  --app=http://localhost:5000/kiosk ^
  --disable-pinch ^
  --overscroll-history-navigation=0 ^
  --disable-features=TranslateUI ^
  --no-first-run
```

- Set as startup task in Windows Task Scheduler
- Also start `python print_server.py` as a startup service
- Set `localStorage.setItem('device_token', '<token>')` via a one-time setup URL

### Step 7.7 — Smoke Test Checklist

- [ ] Open kiosk URL → Welcome screen loads
- [ ] Full order flow from Welcome → Order Complete
- [ ] Real UPI payment (test mode) completes and advances screen
- [ ] Receipt prints automatically
- [ ] Admin login works
- [ ] Admin can add a new menu item → appears on kiosk immediately
- [ ] Toggle item unavailable → shows greyed on kiosk
- [ ] Orders appear in admin live orders view
- [ ] Daily report shows correct revenue
- [ ] Kiosk heartbeat updates device status in admin

---

## Quick Reference: File Creation Order

| Stage | Key Files Created                                      |
|-------|--------------------------------------------------------|
| 1     | `static/kiosk/**` — full SPA with mock data            |
| 2     | `backend/app/__init__.py`, `config.py`, `run.py`, kiosk blueprint stubs, update `api.js` to fetch |
| 3     | `extensions.py`, all models, migrations, services, seed.py, real DB routes |
| 4     | `payment_service.py`, webhook route, update payment.js for real QR |
| 5     | `print_server.py`, `printer.js`, wire payment-success screen |
| 6     | `static/admin/**` — full admin SPA                     |
| 7     | Dockerfile, docker-compose, nginx.conf, hardening      |
