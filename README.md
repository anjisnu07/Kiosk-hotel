# Hotel Kiosk — Self-Service Ordering & Billing Platform

A self-service kiosk ordering and billing system for pubs, bars, and restaurants. Customers browse the menu, build a cart, and pay via UPI — entirely on their own. Staff only prepare and serve. No counter queues, no billing delays.

---

## What It Does

### For Customers (Kiosk Touchscreen)
- **Browse the menu** across categories: Beer, Whiskey, Cocktails, Wine, Starters, Snacks
- **View item details** — description, price, large image/icon
- **Build a cart** with quantity controls, real-time subtotal and GST calculation
- **Pay via UPI** — a QR code is generated per order; scan with GPay, PhonePe, Paytm, or any UPI app
- **Automatic receipt** — prints on the thermal printer after payment
- **Order number** displayed on screen — show at counter to collect

### For Pub Managers (Admin Dashboard — coming in Stage 6)
- Manage menu categories and items (add, edit, toggle availability)
- Monitor live orders as they come in
- View sales reports: daily revenue, hourly breakdown, top-selling items
- Monitor kiosk device health (online/offline status)
- Register new kiosk devices

### System Capabilities
- **Multi-pub**: single backend serves multiple pub locations, all data scoped per pub
- **Multi-kiosk**: each pub can run multiple kiosk terminals simultaneously
- **Inactivity reset**: kiosk auto-returns to welcome screen after 90 seconds of no interaction
- **Payment timeout**: 5-minute countdown on payment screen; auto-cancels on expiry
- **Unavailable items**: items can be toggled off without deleting them
- **Snapshotted orders**: item names and prices are locked at order time — menu changes don't affect past orders

---

## Current Status

| Stage | What | Status |
|-------|------|--------|
| Stage 1 | Kiosk UI — all 8 screens, SPA router, cart logic, timers | ✅ Complete |
| Stage 2 | Flask microservice — serving SPA + mock API endpoints | ✅ Complete (Steps 2.1–2.4) |
| Stage 3 | Database layer — PostgreSQL models, migrations, real data | Not started |
| Stage 4 | Payment integration — Razorpay, QR, webhooks | Not started |
| Stage 5 | Printer integration — ESC/POS thermal receipt | Not started |
| Stage 6 | Admin dashboard — full management UI | Not started |
| Stage 7 | Hardening — security, Docker, Nginx, deployment | Not started |

---

## Quick Start

### Requirements
- Python 3.11+
- pip / virtualenv

### Run

```bash
cd backend
bash start.sh
```

Then open your browser at:

```
http://localhost:5000/kiosk
```

The `start.sh` script automatically creates a virtual environment and installs dependencies on first run.

### Manual setup (if preferred)

```bash
cd backend
python3 -m venv venv
venv/bin/pip install -r requirements.txt
venv/bin/python run.py
```

---

## How to Test the Full Flow

1. Open `http://localhost:5000/kiosk`
2. Tap **TAP TO START**
3. Choose a category (e.g. Beer)
4. Add items to cart — tap a card for detail view, or hit **+ Add** directly
5. Notice **Budweiser** is greyed out — it's marked unavailable
6. Tap the cart icon → review your order, adjust quantities
7. Tap **Proceed to Pay** → QR code appears
8. **To simulate payment:** wait ~20 seconds (the mock API auto-confirms), or press **`1`** on your keyboard for instant success
9. Payment success screen → auto-advances to order complete
10. Giant order number displayed → 15-second countdown → returns to welcome

---

## Project Structure

```
Hotel-kiosk/
├── SPEC.md                        # Full product specification
├── IMPLEMENTATION_PLAN.md         # Stepwise build plan with progress tracking
├── README.md                      # This file
└── backend/
    ├── start.sh                   # One-command startup script
    ├── run.py                     # Flask entry point
    ├── requirements.txt           # Python dependencies
    ├── .env.example               # Environment variable template
    ├── app/
    │   ├── __init__.py            # Flask app factory
    │   ├── config.py              # Dev/prod config
    │   └── api/
    │       └── kiosk/
    │           ├── __init__.py    # Blueprint registration
    │           └── routes.py      # All 9 mock API endpoints
    └── static/
        └── kiosk/
            ├── index.html         # SPA shell — single HTML file
            ├── css/
            │   └── main.css       # Full dark-theme stylesheet
            └── js/
                ├── state.js       # Global app state (cart, order, pub config)
                ├── api.js         # fetch wrapper for Flask API
                ├── app.js         # Hash router + inactivity timer + bootstrap
                ├── components/
                │   ├── countdown.js     # Reusable countdown timer
                │   └── error-modal.js   # Full-screen error overlay
                ├── utils/
                │   └── printer.js       # Print server client (stub for now)
                └── screens/
                    ├── welcome.js        # Screen 1 — Welcome / idle
                    ├── categories.js     # Screen 2 — Menu categories grid
                    ├── items.js          # Screen 3 — Item list per category
                    ├── item-detail.js    # Screen 4 — Item detail + qty selector
                    ├── cart.js           # Screen 5 — Cart review + order submit
                    ├── payment.js        # Screen 6 — QR code + countdown + polling
                    ├── payment-success.js # Screen 7 — Success + print trigger
                    └── order-complete.js  # Screen 8 — Order number + auto-return
```

---

## API Endpoints (Stage 1 — Mock)

All endpoints are prefixed `/api/v1/kiosk/`.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/pub/config` | Pub name, tax rate, currency |
| `GET` | `/menu` | Full menu: categories + items |
| `GET` | `/menu/categories` | Category list |
| `GET` | `/menu/categories/<id>/items` | Items in a category |
| `POST` | `/orders` | Create order from cart |
| `GET` | `/orders/<id>` | Order detail + receipt data |
| `PATCH` | `/orders/<id>/cancel` | Cancel an order |
| `POST` | `/payments/initiate` | Generate UPI QR for an order |
| `GET` | `/payments/<id>/status` | Poll payment status |
| `POST` | `/device/heartbeat` | Kiosk liveness ping |

**Mock payment behaviour:** payment status returns `payment_pending` until 20 seconds after initiation, then automatically returns `payment_success`. This lets the full demo flow run without a real payment gateway.

---

## Kiosk Screens

| # | Screen | Route | Key Behaviour |
|---|--------|-------|---------------|
| 1 | Welcome | `#welcome` | Animated background, pulsing CTA, menu pre-fetched in background |
| 2 | Categories | `#categories` | 3-column grid, live from API, cart badge |
| 3 | Items | `#items` | 2-column grid, unavailable items greyed, flash on add |
| 4 | Item Detail | `#item-detail` | Large emoji, description, quantity selector, line total |
| 5 | Cart | `#cart` | Edit quantities, remove items, live subtotal/GST/total |
| 6 | Payment | `#payment` | QR code rendered, 5-min countdown, 3s poll loop |
| 7 | Payment Success | `#payment-success` | Animated checkmark, triggers receipt print |
| 8 | Order Complete | `#order-complete` | Giant order number, 15s auto-return |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, Vanilla JavaScript (ES6+) |
| SPA Routing | Hash-based (`#welcome`, `#cart`, etc.) |
| QR Code | qrcode.js (CDN) |
| Backend | Python 3.11 + Flask 3.x |
| API | REST JSON — Flask Blueprint (`/api/v1/kiosk/`) |
| State (Stage 1) | In-memory Python dicts |
| Database (Stage 3) | PostgreSQL + Flask-SQLAlchemy + Flask-Migrate |
| Cache (Stage 3) | Redis |
| Payments (Stage 4) | Razorpay (UPI + card) |
| Printing (Stage 5) | python-escpos + local Flask print server |
| Production server | Gunicorn + Nginx |

---

## Design

- **Dark pub theme** — near-black warm background, amber/gold accents
- **Touch-first** — all tap targets minimum 60px, large cards, no hover-only interactions
- **Smooth transitions** — 140ms fade between screens
- **Inactivity timeout** — 90 seconds idle on any screen → reset to welcome, cart cleared
- **Error resilience** — all API failures surface a dismissable error modal with retry

---

## Roadmap

```
Stage 3 — PostgreSQL DB layer         → real menu/order persistence
Stage 4 — Razorpay payment integration → live UPI payments, webhooks
Stage 5 — ESC/POS thermal printer     → automatic receipt on payment
Stage 6 — Admin dashboard             → menu management, live orders, reports
Stage 7 — Hardening & deployment      → Docker, Nginx, HTTPS, monitoring
```

See `IMPLEMENTATION_PLAN.md` for the detailed step-by-step build plan with progress tracking.

---

## Kiosk Mode (Touchscreen Deployment)

To run in full kiosk mode on a Windows touchscreen terminal:

```bat
"C:\Program Files\Google\Chrome\Application\chrome.exe" ^
  --kiosk ^
  --app=http://localhost:5000/kiosk ^
  --disable-pinch ^
  --overscroll-history-navigation=0 ^
  --disable-features=TranslateUI ^
  --no-first-run
```

- Set as a Windows startup task in Task Scheduler
- Disable Task Manager and Alt+Tab via Group Policy for full lockdown
- See `SPEC.md` Section 10 for full security hardening checklist
