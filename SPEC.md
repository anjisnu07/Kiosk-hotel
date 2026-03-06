# Self-Service Kiosk Ordering & Billing Platform — Product Specification

## Table of Contents

1. [Product Overview](#1-product-overview)
2. [System Architecture](#2-system-architecture)
3. [Technology Stack](#3-technology-stack)
4. [Database Design](#4-database-design)
5. [Backend API (Python / Flask)](#5-backend-api-python--flask)
6. [Kiosk Application (HTML/CSS/JS)](#6-kiosk-application-htmlcssjs)
7. [Admin Dashboard (HTML/CSS/JS)](#7-admin-dashboard-htmlcssjs)
8. [Payment Integration](#8-payment-integration)
9. [Printer Integration](#9-printer-integration)
10. [Security](#10-security)
11. [Error Handling & Resilience](#11-error-handling--resilience)
12. [Monitoring & Observability](#12-monitoring--observability)
13. [Scalability & Multi-Tenant Design](#13-scalability--multi-tenant-design)
14. [Development Phases (MVP Roadmap)](#14-development-phases-mvp-roadmap)
15. [Future Features](#15-future-features)
16. [Folder Structure](#16-folder-structure)

---

## 1. Product Overview

### What Is This?

A **self-service kiosk ordering and billing platform** designed for pubs, restaurants, food courts, and quick-service restaurants. Customers interact with a touchscreen kiosk to browse the menu, place orders, and pay — entirely without counter staff involvement in those steps.

### Core Problem Solved

Traditional pub/restaurant counters require staff to:
- Take orders verbally
- Calculate bills
- Collect payments
- Print receipts

This system removes all of that. Staff only **prepare and hand over** food/drinks. The kiosk handles everything else.

### Basic Customer Flow

```
Customer walks to kiosk
        ↓
Browses menu categories and items
        ↓
Adds items to cart
        ↓
Proceeds to payment (UPI / card)
        ↓
Payment confirmed
        ↓
Receipt prints automatically
        ↓
Customer shows receipt / order number at counter
        ↓
Staff serves the order
```

### Who Uses This?

| User Type       | Interface          | Purpose                                      |
|-----------------|--------------------|----------------------------------------------|
| Customer        | Kiosk touchscreen  | Browse menu, place order, pay                |
| Pub/Bar Staff   | No interface (receive printed receipts) | Prepare and serve orders       |
| Pub Manager     | Admin dashboard    | Manage menu, view orders, view reports       |
| System Admin    | Admin dashboard    | Manage devices, pubs, system-level settings  |

---

## 2. System Architecture

### High-Level Architecture

```
[Customer]
    |
    v
[Kiosk Device — Chrome in Kiosk Mode (HTML/CSS/JS SPA)]
    |
    | HTTPS REST API calls (fetch)
    v
[Backend — Python Flask]
    |
    |---------> [PostgreSQL Database]
    |
    |---------> [Redis Cache] (menu, session tokens, device state)
    |
    |---------> [Payment Gateway] (UPI / Razorpay / Stripe)
    |
    |---------> [Local File Storage / Object Storage] (menu images)
    |
[Admin Dashboard — HTML/CSS/JS SPA (served by Flask)]
    |
    | HTTPS REST API calls (fetch)
    v
[Backend — Python Flask]
```

### Architecture Layers

```
Presentation Layer     → HTML/CSS/JS Kiosk SPA + HTML/CSS/JS Admin SPA
Application Layer      → Flask Blueprints + Request Parsing
Service Layer          → Business Logic (Order Engine, Payment Service, Menu CMS, etc.)
Data Layer             → PostgreSQL (persistent) + Redis (cache/session)
Integration Layer      → Payment Gateway APIs, ESC/POS Printer (via print server)
```

### Component Interaction Summary

| Component            | Talks To                          | Protocol           |
|----------------------|-----------------------------------|--------------------|
| Kiosk HTML/JS App    | Flask Backend                     | HTTPS REST (fetch) |
| Admin HTML/JS App    | Flask Backend                     | HTTPS REST (fetch) |
| Flask Backend        | PostgreSQL                        | TCP (psycopg2)     |
| Flask Backend        | Redis                             | TCP                |
| Flask Backend        | Payment Gateway                   | HTTPS REST         |
| Payment Gateway      | Flask Backend (webhook)           | HTTPS POST         |
| Kiosk JS App         | Print Server (local)              | HTTP localhost     |

> **Kiosk mode**: Chrome browser launched with `--kiosk --app=http://localhost` flags. The Flask app serves the kiosk HTML on the same machine or via LAN. The browser runs fullscreen with no address bar, no tabs, no system UI.

---

## 3. Technology Stack

### Frontend (Kiosk + Admin)

| Tool              | Purpose                                                    |
|-------------------|------------------------------------------------------------|
| HTML5             | Page structure for all screens                             |
| CSS3              | Styling, animations, transitions, responsive layout        |
| Vanilla JavaScript (ES6+) | State management, routing, API calls, DOM updates  |
| fetch API         | HTTP requests to Flask backend                             |
| qrcode.js         | Render UPI payment QR codes in browser                     |
| Chart.js          | Bar/line charts for admin reports                          |
| localStorage      | Persist cart state, device token, session JWT              |
| CSS Custom Properties | Theming (pub branding colors)                          |

> No frontend framework (React/Vue) — kept simple and dependency-free. All state lives in plain JS objects and localStorage.

### Backend

| Tool              | Version  | Purpose                                          |
|-------------------|----------|--------------------------------------------------|
| Python            | 3.11+    | Backend language                                 |
| Flask             | 3.x      | Web framework                                    |
| Flask-SQLAlchemy  | 3.x      | ORM for PostgreSQL                               |
| Flask-Migrate     | 4.x      | Database migrations (Alembic under the hood)     |
| Flask-JWT-Extended| 4.x      | JWT access + refresh tokens for admin auth       |
| Flask-CORS        | 4.x      | Cross-origin headers for SPA requests            |
| psycopg2-binary   | 2.x      | PostgreSQL driver                                |
| redis-py          | 5.x      | Redis client                                     |
| bcrypt            | 4.x      | Password hashing                                 |
| requests          | 2.x      | HTTP client for payment gateway calls            |
| python-dotenv     | 1.x      | Load .env config                                 |
| gunicorn          | 21.x     | WSGI server for production                       |
| Werkzeug          | (Flask dep) | Request/response utilities                    |

### Database

| Tool         | Purpose                                  |
|--------------|------------------------------------------|
| PostgreSQL   | Primary relational database              |
| Redis        | Caching menu, session tokens, device TTL |

### Infrastructure (Cloud)

| Service            | Options                           | Purpose                    |
|--------------------|-----------------------------------|----------------------------|
| Compute            | AWS EC2 / GCP Compute / DO Droplet| Run Flask + Gunicorn       |
| Managed DB         | AWS RDS / DO Managed PostgreSQL   | PostgreSQL database        |
| Cache              | AWS ElastiCache / DO Redis        | Redis instance             |
| File Storage       | Local disk (MVP) / S3 (production)| Menu item images           |
| CDN (optional)     | Cloudflare / AWS CloudFront       | Fast image/asset delivery  |
| Reverse Proxy      | Nginx                             | HTTPS termination, routing |

---

## 4. Database Design

### Entity Relationship Summary

```
pubs (1) ────────── (many) kiosks
pubs (1) ────────── (many) menu_categories
menu_categories (1) ── (many) menu_items
orders (1) ─────────── (many) order_items
order_items (many) ─── (1) menu_items
orders (1) ─────────── (1) payments
kiosks (1) ─────────── (many) orders
```

### Tables

---

#### `pubs`
Stores pub/restaurant locations. Multi-tenant root entity.

| Column        | Type         | Notes                          |
|---------------|--------------|--------------------------------|
| id            | UUID PK      |                                |
| name          | VARCHAR(200) | Pub name                       |
| address       | TEXT         |                                |
| phone         | VARCHAR(20)  |                                |
| logo_url      | TEXT         | Stored in file/object storage  |
| tax_percent   | NUMERIC(5,2) | GST or local tax               |
| is_active     | BOOLEAN      | Soft-delete                    |
| created_at    | TIMESTAMP    |                                |

---

#### `kiosks`
One row per physical kiosk device.

| Column         | Type         | Notes                                |
|----------------|--------------|--------------------------------------|
| id             | UUID PK      |                                      |
| pub_id         | UUID FK      | References pubs                      |
| device_name    | VARCHAR(100) | e.g. "Kiosk 1", "Entrance Kiosk"    |
| device_token   | TEXT         | Auth token sent in X-Device-Token header |
| status         | VARCHAR(20)  | online / offline / error             |
| last_heartbeat | TIMESTAMP    | Updated every 30s by kiosk JS        |
| created_at     | TIMESTAMP    |                                      |

---

#### `menu_categories`
Groups of menu items (e.g. Beer, Cocktails, Snacks).

| Column       | Type         | Notes                         |
|--------------|--------------|-------------------------------|
| id           | UUID PK      |                               |
| pub_id       | UUID FK      | References pubs               |
| name         | VARCHAR(100) |                               |
| display_order| INTEGER      | For UI ordering               |
| is_active    | BOOLEAN      |                               |
| image_url    | TEXT         | Optional category image       |
| created_at   | TIMESTAMP    |                               |

---

#### `menu_items`
Individual products.

| Column          | Type          | Notes                          |
|-----------------|---------------|--------------------------------|
| id              | UUID PK       |                                |
| category_id     | UUID FK       | References menu_categories     |
| pub_id          | UUID FK       | Denormalized for fast queries  |
| name            | VARCHAR(200)  |                                |
| description     | TEXT          |                                |
| price           | NUMERIC(10,2) | Base price before tax          |
| image_url       | TEXT          |                                |
| is_available    | BOOLEAN       | Toggle off when out of stock   |
| is_active       | BOOLEAN       | Soft-delete                    |
| display_order   | INTEGER       |                                |
| created_at      | TIMESTAMP     |                                |
| updated_at      | TIMESTAMP     |                                |

---

#### `orders`
One order per customer session at the kiosk.

| Column          | Type          | Notes                                   |
|-----------------|---------------|-----------------------------------------|
| id              | UUID PK       |                                         |
| order_number    | VARCHAR(20)   | Human-readable (e.g. #0042)             |
| pub_id          | UUID FK       |                                         |
| kiosk_id        | UUID FK       |                                         |
| status          | VARCHAR(30)   | See order lifecycle below               |
| subtotal        | NUMERIC(10,2) | Sum of item prices                      |
| tax_amount      | NUMERIC(10,2) |                                         |
| total_amount    | NUMERIC(10,2) | subtotal + tax                          |
| payment_method  | VARCHAR(50)   | upi / card / cash                       |
| created_at      | TIMESTAMP     |                                         |
| updated_at      | TIMESTAMP     |                                         |

**Order Lifecycle (status values)**:
```
created → payment_pending → payment_success → printed → served → completed
                         ↘ payment_failed
                         ↘ cancelled
```

---

#### `order_items`
Line items in each order.

| Column        | Type          | Notes                         |
|---------------|---------------|-------------------------------|
| id            | UUID PK       |                               |
| order_id      | UUID FK       |                               |
| menu_item_id  | UUID FK       |                               |
| item_name     | VARCHAR(200)  | Snapshot at time of order     |
| unit_price    | NUMERIC(10,2) | Snapshot at time of order     |
| quantity      | INTEGER       |                               |
| subtotal      | NUMERIC(10,2) | unit_price * quantity         |

> Item name and price are **snapshotted** at order time so historical orders are unaffected by future menu changes.

---

#### `payments`
One payment record per order.

| Column             | Type          | Notes                            |
|--------------------|---------------|----------------------------------|
| id                 | UUID PK       |                                  |
| order_id           | UUID FK       | One-to-one                       |
| gateway_order_id   | VARCHAR(100)  | ID from payment gateway          |
| gateway_payment_id | VARCHAR(100)  | Confirmed payment ID             |
| gateway_signature  | TEXT          | Webhook signature for verify     |
| amount             | NUMERIC(10,2) |                                  |
| currency           | VARCHAR(10)   | INR / USD etc.                   |
| status             | VARCHAR(20)   | pending / success / failed       |
| method             | VARCHAR(50)   | upi / card                       |
| paid_at            | TIMESTAMP     |                                  |
| created_at         | TIMESTAMP     |                                  |

---

#### `admin_users`
Pub managers and system admins.

| Column      | Type         | Notes                       |
|-------------|--------------|-----------------------------|
| id          | UUID PK      |                             |
| pub_id      | UUID FK      | NULL for system admin       |
| email       | VARCHAR(200) | Unique                      |
| password    | TEXT         | Bcrypt hash                 |
| role        | VARCHAR(20)  | admin / manager             |
| is_active   | BOOLEAN      |                             |
| created_at  | TIMESTAMP    |                             |

---

## 5. Backend API (Python / Flask)

### Project Folder Structure

```
backend/
├── app/
│   ├── __init__.py              # Flask app factory (create_app)
│   ├── config.py                # Config classes (Dev, Prod) via python-dotenv
│   ├── extensions.py            # db, migrate, jwt, redis, cors singletons
│   ├── models/                  # Flask-SQLAlchemy ORM models
│   │   ├── pub.py
│   │   ├── kiosk.py
│   │   ├── menu.py
│   │   ├── order.py
│   │   └── payment.py
│   ├── api/
│   │   ├── kiosk/               # Blueprint: /api/v1/kiosk/
│   │   │   ├── __init__.py
│   │   │   ├── menu.py
│   │   │   ├── orders.py
│   │   │   ├── payments.py
│   │   │   └── device.py
│   │   ├── admin/               # Blueprint: /api/v1/admin/
│   │   │   ├── __init__.py
│   │   │   ├── auth.py
│   │   │   ├── menu.py
│   │   │   ├── orders.py
│   │   │   ├── reports.py
│   │   │   └── devices.py
│   │   └── webhooks/            # Blueprint: /api/v1/webhooks/
│   │       ├── __init__.py
│   │       └── payment.py
│   ├── services/                # Business logic (no Flask/HTTP deps)
│   │   ├── menu_service.py
│   │   ├── order_service.py
│   │   ├── payment_service.py
│   │   ├── receipt_service.py
│   │   └── device_service.py
│   └── utils/
│       ├── auth.py              # device_token_required decorator
│       ├── order_number.py      # Generate human-readable order numbers
│       └── image_upload.py      # Save uploaded images to disk/S3
├── migrations/                  # Flask-Migrate / Alembic migrations
├── tests/
├── static/                      # Served by Flask (kiosk + admin HTML/JS/CSS)
│   ├── kiosk/
│   └── admin/
├── .env
├── requirements.txt
├── run.py                       # Dev entry point
└── Dockerfile
```

### API Endpoints

#### Kiosk Routes — Blueprint prefix: `/api/v1/kiosk`
Auth: `X-Device-Token: <device_token>` header required on all routes.

| Method | Path                              | Description                        |
|--------|-----------------------------------|------------------------------------|
| GET    | /menu                             | Full menu: all categories + items  |
| GET    | /menu/categories                  | List active categories             |
| GET    | /menu/categories/<cat_id>/items   | Items in a category                |
| POST   | /orders                           | Create a new order                 |
| GET    | /orders/<order_id>                | Get order details & status         |
| POST   | /payments/initiate                | Create payment, get QR data        |
| GET    | /payments/<order_id>/status       | Poll payment status                |
| POST   | /device/heartbeat                 | Kiosk sends 30s heartbeat ping     |

#### Admin Routes — Blueprint prefix: `/api/v1/admin`
Auth: `Authorization: Bearer <jwt_token>` header on all routes except login.

| Method | Path                              | Description                        |
|--------|-----------------------------------|------------------------------------|
| POST   | /auth/login                       | Admin login → access + refresh JWT |
| POST   | /auth/refresh                     | Refresh access token               |
| GET    | /menu/categories                  | List categories                    |
| POST   | /menu/categories                  | Create category                    |
| PUT    | /menu/categories/<id>             | Update category                    |
| DELETE | /menu/categories/<id>             | Soft delete category               |
| GET    | /menu/items                       | List all items                     |
| POST   | /menu/items                       | Create item (multipart for image)  |
| PUT    | /menu/items/<id>                  | Update item                        |
| DELETE | /menu/items/<id>                  | Soft delete item                   |
| PATCH  | /menu/items/<id>/availability     | Toggle item available on/off       |
| GET    | /orders                           | List orders (filter by status/date)|
| GET    | /orders/<id>                      | Order detail with items            |
| PATCH  | /orders/<id>/status               | Update order status                |
| GET    | /reports/daily                    | Daily sales summary                |
| GET    | /reports/hourly                   | Orders per hour                    |
| GET    | /reports/top-items                | Best selling items                 |
| GET    | /devices                          | List all kiosks + status           |
| POST   | /devices                          | Register new kiosk, get token      |
| GET    | /devices/<id>                     | Kiosk detail + last heartbeat      |

#### Webhook Routes — Blueprint prefix: `/api/v1/webhooks`
No auth header — signature-verified via HMAC.

| Method | Path      | Description                           |
|--------|-----------|---------------------------------------|
| POST   | /payment  | Payment gateway confirmation webhook  |

### Standard JSON Response Format

All endpoints return:
```json
// Success
{"success": true, "data": { ... }}

// Error
{"success": false, "error": {"code": "ITEM_UNAVAILABLE", "message": "Item is currently unavailable"}}
```

### Service Layer Details

#### `order_service.py`
```python
def create_order(kiosk_id, items):
    # 1. Load all menu_item rows by IDs in items[]
    # 2. Validate each is is_available=True and is_active=True
    # 3. Snapshot item name and price per line
    # 4. Calculate subtotal = sum(unit_price * qty)
    # 5. Get pub tax_percent, calculate tax_amount
    # 6. total_amount = subtotal + tax_amount
    # 7. Generate order_number (padded sequential per pub)
    # 8. Insert order + order_items rows
    # 9. Return order object
```

#### `payment_service.py`
```python
def initiate_payment(order_id):
    # 1. Load order, verify status == 'created'
    # 2. Call Razorpay Orders API (POST /v1/orders)
    # 3. Store gateway_order_id in payments table, status='pending'
    # 4. Update order status = 'payment_pending'
    # 5. Return {gateway_order_id, qr_image_url, amount}

def handle_webhook(payload, signature):
    # 1. Verify HMAC-SHA256 signature using Razorpay secret
    # 2. Extract gateway_order_id, gateway_payment_id
    # 3. Find payment row by gateway_order_id
    # 4. Mark payment status = 'success' / 'failed'
    # 5. Update order status accordingly
    # 6. If success: generate receipt data, cache it in Redis
```

#### `receipt_service.py`
```python
def generate_receipt(order_id):
    # 1. Load order + order_items + pub info
    # 2. Build receipt dict: {pub_name, order_number, items[], subtotal, tax, total, method}
    # 3. Return structured data to kiosk via /orders/<id> endpoint
    # Kiosk JS sends this data to the local print server
```

#### `device_service.py`
```python
def record_heartbeat(kiosk_id):
    # UPDATE kiosks SET last_heartbeat=NOW(), status='online' WHERE id=kiosk_id

def get_device_status(kiosk_id):
    # If last_heartbeat > 60s ago → 'offline'
    # Else → 'online'
```

---

## 6. Kiosk Application (HTML/CSS/JS)

The kiosk runs as a **Single Page Application** served by Flask, displayed in Chrome launched in `--kiosk` mode. No browser chrome (address bar, tabs) is visible. All navigation is JS-driven (hash routing: `/#welcome`, `/#categories`, etc.).

### App Folder Structure

```
static/kiosk/
├── index.html                   # Single HTML file — all screens rendered here
├── css/
│   ├── main.css                 # Global styles, CSS variables (pub theme)
│   ├── welcome.css
│   ├── categories.css
│   ├── items.css
│   ├── cart.css
│   ├── payment.css
│   └── order-complete.css
├── js/
│   ├── app.js                   # Router, init, inactivity timer
│   ├── api.js                   # fetch wrapper with device token header
│   ├── state.js                 # Global state object (cart, current order, etc.)
│   ├── screens/
│   │   ├── welcome.js
│   │   ├── categories.js
│   │   ├── items.js
│   │   ├── item-detail.js
│   │   ├── cart.js
│   │   ├── payment.js
│   │   ├── payment-success.js
│   │   └── order-complete.js
│   ├── components/
│   │   ├── item-card.js         # Reusable item card HTML builder
│   │   ├── cart-row.js          # Cart line item HTML builder
│   │   ├── countdown.js         # Countdown timer component
│   │   └── error-modal.js       # Error overlay
│   └── utils/
│       ├── printer.js           # Send receipt to local print server
│       └── storage.js           # localStorage helpers
├── assets/
│   └── placeholder.png          # Fallback image
└── lib/
    └── qrcode.min.js            # qrcode.js library (local copy, no CDN)
```

### Routing (Hash-based SPA)

```javascript
// app.js
const routes = {
  '#welcome':          WelcomeScreen,
  '#categories':       CategoriesScreen,
  '#items':            ItemsScreen,         // reads location.hash params
  '#item-detail':      ItemDetailScreen,
  '#cart':             CartScreen,
  '#payment':          PaymentScreen,
  '#payment-success':  PaymentSuccessScreen,
  '#order-complete':   OrderCompleteScreen,
};

window.addEventListener('hashchange', () => router.navigate(location.hash));
```

### State Management

```javascript
// state.js — single source of truth
const AppState = {
  cart: [],             // [{id, name, price, qty, image_url}]
  currentOrder: null,   // order object after POST /orders
  currentPayment: null, // payment object
  menu: null,           // cached menu from API
  pubConfig: null,      // pub name, logo, tax_percent
  deviceToken: localStorage.getItem('device_token'),
};
```

### Screen Specifications

---

#### Screen 1: Welcome Screen
**Hash route**: `#welcome`

**Purpose**: Entry point. Idle display when no customer is interacting.

**HTML/CSS**:
- Full viewport, pub branding background (CSS custom property `--pub-color`)
- Pub logo (`<img>` loaded from pub config API)
- Large "TAP TO START" button (CSS animated pulse)
- Subtle CSS animation or looping background gradient

**JS Behavior**:
- On load: `api.getMenu()` → cache in `AppState.menu`
- On button click: `location.hash = '#categories'`
- Inactivity timer: `setTimeout(resetToWelcome, 90000)` — reset on any touch/click event
- `resetToWelcome()`: clears `AppState.cart`, navigates to `#welcome`

---

#### Screen 2: Menu Categories Screen
**Hash route**: `#categories`

**Purpose**: Show top-level menu groupings.

**HTML/CSS**:
- CSS Grid of category cards (2–3 columns)
- Each card: `<img>` + `<h3>` category name, hover/touch highlight
- Cart icon (top-right, fixed position) with badge showing `AppState.cart.length`
- Back button (returns to `#welcome`)

**JS Behavior**:
- Reads categories from `AppState.menu` (pre-fetched on Welcome Screen)
- On category card click: store selected `categoryId`, navigate to `#items`
- Cart icon click: navigate to `#cart`

---

#### Screen 3: Item List Screen
**Hash route**: `#items`

**Purpose**: Show all items within a selected category.

**HTML/CSS**:
- Header with category name + back button
- Scrollable CSS Grid of item cards
- Each card: image, name, price, "Add" button
- Unavailable items: CSS class `.unavailable` (greyed, button disabled, "Unavailable" badge)
- Cart badge always visible in header

**JS Behavior**:
- Filter `AppState.menu.items` by selected `categoryId`
- "Add" button: push item to `AppState.cart` (or increment qty), update cart badge, CSS flash animation on button
- Item card click: navigate to `#item-detail` with item ID

---

#### Screen 4: Item Detail Screen
**Hash route**: `#item-detail`

**Purpose**: Full item info with quantity selector.

**HTML/CSS**:
- Large item image (half viewport height)
- Item name, description, price
- Quantity row: `[-]` `[count]` `[+]` styled buttons
- "Add to Cart" CTA button (full width, brand color)
- Back button

**JS Behavior**:
- Load item data from `AppState.menu` by stored item ID
- Qty defaults to 1; `-` button disabled at 1
- "Add to Cart": add/merge into `AppState.cart`, navigate back to `#items`

---

#### Screen 5: Cart Screen
**Hash route**: `#cart`

**Purpose**: Review and edit order before payment.

**HTML/CSS**:
- Scrollable list of cart rows
- Each row: image thumbnail, name, qty controls `[-][n][+]`, line subtotal, `[X]` remove
- Summary section (sticky bottom): Subtotal / Tax / **TOTAL**
- "Clear Cart" text button
- "PROCEED TO PAY" button (disabled + greyed if cart empty)

**JS Behavior**:
- All calculations done client-side in real-time on any qty change
- `subtotal = sum(item.price * item.qty)`
- `tax = subtotal * (pubConfig.tax_percent / 100)`
- `total = subtotal + tax`
- "Proceed to Pay":
  1. `POST /api/v1/kiosk/orders` with cart items
  2. Store returned order in `AppState.currentOrder`
  3. Navigate to `#payment`

---

#### Screen 6: Payment Screen
**Hash route**: `#payment`

**Purpose**: Display UPI QR and wait for payment confirmation.

**HTML/CSS**:
- Condensed order summary (items + total)
- QR code rendered by `qrcode.js` in a `<canvas>` element
- Countdown timer (`MM:SS`, CSS styled, turns red under 60s)
- "Waiting for payment..." status text (animated dots)
- "Cancel" button

**JS Behavior**:
- On load: `POST /api/v1/kiosk/payments/initiate` → get `{gateway_order_id, qr_string, amount}`
- Render QR using `QRCode.toCanvas(canvas, qr_string)`
- Start countdown from 5:00 using `setInterval`
- Poll `GET /api/v1/kiosk/payments/<order_id>/status` every 3 seconds
  - On `success` → clear poll + timer → navigate to `#payment-success`
  - On `failed` → show error modal → navigate back to `#cart`
- On timer expiry → `POST /api/v1/kiosk/orders/<id>/cancel` → show "timed out" modal → navigate to `#welcome`
- "Cancel" → confirm dialog (`window.confirm`) → cancel order → navigate to `#cart`

---

#### Screen 7: Payment Success Screen
**Hash route**: `#payment-success`

**Purpose**: Confirm payment, trigger receipt print.

**HTML/CSS**:
- Large green checkmark (CSS animated SVG or Unicode ✓ styled large)
- "Payment Successful!" heading
- Amount paid, order number
- "Printing receipt..." text with CSS spinner
- Auto-advancing progress bar

**JS Behavior**:
- On load: call `printer.printReceipt(AppState.currentOrder)` (sends to local print server)
- `setTimeout(() => location.hash = '#order-complete', 3000)`

---

#### Screen 8: Order Complete Screen
**Hash route**: `#order-complete`

**Purpose**: Final instruction screen.

**HTML/CSS**:
- Order number displayed very large (e.g. `font-size: 8rem`, bold)
- "Show this number at the counter to collect your order"
- Pub branding footer
- Countdown bar showing return to Welcome ("Returning in 15s...")

**JS Behavior**:
- `setTimeout(resetToWelcome, 15000)`
- `resetToWelcome()`: clears `AppState.cart`, `AppState.currentOrder`, navigates to `#welcome`

---

### Kiosk Mode Setup

**Windows (Chrome)**:
```bat
chrome.exe --kiosk --app=http://localhost:5000/kiosk --disable-pinch --overscroll-history-navigation=0
```
- Disable Task Manager via Group Policy
- Set Chrome as default browser, auto-launch on startup via Task Scheduler
- Windows 10/11 Assigned Access (optional, for full OS lock)

**Linux (Chrome/Chromium)**:
```bash
chromium-browser --kiosk --app=http://localhost:5000/kiosk --noerrdialogs --disable-infobars
```

---

## 7. Admin Dashboard (HTML/CSS/JS)

A separate HTML/CSS/JS SPA served by Flask at `/admin`. Uses the same Flask REST API with JWT auth.

### App Folder Structure

```
static/admin/
├── index.html                   # Single HTML shell
├── css/
│   ├── main.css                 # Layout, sidebar, global styles
│   ├── dashboard.css
│   ├── menu.css
│   ├── orders.css
│   ├── reports.css
│   └── devices.css
├── js/
│   ├── app.js                   # Router, auth guard, sidebar nav
│   ├── api.js                   # fetch wrapper with JWT header
│   ├── auth.js                  # Login, token storage, refresh
│   ├── screens/
│   │   ├── login.js
│   │   ├── dashboard.js
│   │   ├── menu-categories.js
│   │   ├── menu-items.js
│   │   ├── orders.js
│   │   ├── reports.js
│   │   └── devices.js
│   └── components/
│       ├── table.js             # Generic sortable table builder
│       ├── modal.js             # Reusable modal dialog
│       ├── toast.js             # Success/error toast notifications
│       └── confirm.js           # Confirm dialog
└── lib/
    └── chart.min.js             # Chart.js (local copy)
```

### Screens

---

#### Login Screen
- Email + password form
- On submit: `POST /api/v1/admin/auth/login`
- Store `access_token` + `refresh_token` in `localStorage`
- Redirect to `#dashboard`
- All other screens check for valid token (auth guard in `app.js`); redirect to login if missing

---

#### Dashboard Home
**Route**: `#dashboard`

KPI cards (fetched from reports endpoints):
- Today's Revenue (₹)
- Orders Today (count)
- Active Kiosks (online count)
- Top Item Today (name + qty)

Quick-links to all sections in sidebar.

---

#### Menu Management — Categories
**Route**: `#menu-categories`

- Table: category name | display order | status | actions
- Inline toggle for `is_active`
- "Add Category" button → modal form (name, image upload, display order)
- Edit/Delete per row

---

#### Menu Management — Items
**Route**: `#menu-items`

- Filter by category dropdown
- Table: image thumbnail | name | price | category | available | actions
- Inline toggle for `is_available`
- "Add Item" button → modal form (name, description, price, category, image upload)
- Edit/Delete per row

---

#### Live Orders
**Route**: `#orders`

- Filter bar: status dropdown | date picker | kiosk dropdown
- Table: order # | time | items (count) | total | status | actions
- Row click → detail modal (full item list, payment method, timestamps)
- Status update dropdown per row (mark as served, completed)
- Auto-refresh every 10 seconds

---

#### Reports
**Route**: `#reports`

Three sub-tabs:
1. **Daily Sales** — date picker → cards: revenue / order count / avg order value
2. **Hourly Breakdown** — Chart.js bar chart (orders per hour for selected date)
3. **Top Items** — table: item name | qty sold | revenue generated (sortable)

---

#### Device Management
**Route**: `#devices`

- Table: device name | pub | status (colored badge) | last heartbeat | actions
- "Register New Kiosk" → modal form (name, pub) → backend returns generated `device_token` → show once in modal
- Device detail modal: token (masked with copy button), pub, creation date

---

## 8. Payment Integration

### Recommended Gateway

**Razorpay** (India / UPI). Can swap for Stripe (international) with minimal changes to `payment_service.py`.

### Flow

```
1. Customer taps "Proceed to Pay" (JS)
2. JS POSTs cart to /api/v1/kiosk/orders → gets order_id
3. JS POSTs to /api/v1/kiosk/payments/initiate
4. Flask calls Razorpay Orders API → creates payment order
5. Flask stores gateway_order_id in payments table
6. Flask returns {qr_string, gateway_order_id, amount} to JS
7. JS renders QR via qrcode.js on payment screen
8. Customer scans QR with UPI app (GPay, PhonePe, Paytm)
9. Customer completes payment in their UPI app
10. Razorpay sends webhook POST to /api/v1/webhooks/payment
11. Flask verifies HMAC-SHA256 signature
12. Flask updates payment status = 'success'
13. Flask updates order status = 'payment_success'
14. JS polling detects 'payment_success' → advances to success screen
15. JS calls printer to print receipt
```

### Webhook Security (Flask)

```python
import hmac, hashlib
from flask import request, abort

def verify_razorpay_signature(order_id, payment_id, signature):
    secret = current_app.config['RAZORPAY_WEBHOOK_SECRET']
    message = f"{order_id}|{payment_id}"
    expected = hmac.new(secret.encode(), message.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, signature):
        abort(400, "Invalid signature")
```

### Payment Timeout Handling

- JS countdown timer: 5 minutes
- On expiry: `PATCH /api/v1/kiosk/orders/<id>/status` → `{status: 'cancelled'}`
- Flask sets order `cancelled`, payment `failed`
- JS shows "Payment timed out" modal, returns to `#welcome`

---

## 9. Printer Integration

### Hardware

- **Printer type**: ESC/POS compatible thermal receipt printer
- **Connection**: USB
- **Examples**: Epson TM-T20, Star TSP100, GOOJPRT

### Architecture

Because the kiosk runs in a browser (JS cannot talk to USB directly), a **lightweight local print server** runs on the same kiosk machine:

```
Browser JS  →  HTTP POST localhost:6789/print  →  Python print server  →  USB printer
```

### Print Server (`print_server.py`)

A tiny Flask app running locally on the kiosk machine:

```python
from flask import Flask, request
import escpos.printer as escpos

app = Flask(__name__)

@app.route('/print', methods=['POST'])
def print_receipt():
    data = request.json  # {pub_name, order_number, items, subtotal, tax, total, method}
    p = escpos.Usb(0x04b8, 0x0202)  # Epson vendor/product IDs
    p.set(align='center', bold=True)
    p.text(data['pub_name'] + '\n')
    p.set(align='center', bold=False)
    p.text(f"Order #{data['order_number']}\n")
    p.text('----------------------------\n')
    for item in data['items']:
        p.text(f"{item['name']:<20} x{item['qty']}  {item['subtotal']:.2f}\n")
    p.text('----------------------------\n')
    p.text(f"Subtotal: {data['subtotal']:.2f}\n")
    p.text(f"Tax:      {data['tax']:.2f}\n")
    p.text(f"TOTAL:    {data['total']:.2f}\n")
    p.text(f"Payment:  {data['method'].upper()}\n")
    p.text('Thank you! Collect at counter.\n')
    p.cut()
    return {'success': True}

if __name__ == '__main__':
    app.run(port=6789)
```

### JS Printer Call

```javascript
// printer.js
async function printReceipt(order) {
  try {
    await fetch('http://localhost:6789/print', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(order.receipt_data)
    });
  } catch (e) {
    // Printer offline — show order number prominently, log error
    console.error('Print failed:', e);
  }
}
```

### Receipt Format

```
============================
        [PUB NAME]
        [Address Line]
============================
Order #: 0042
Date: 06/03/2026  Time: 14:32
----------------------------
Item              Qty  Price
----------------------------
Kingfisher Beer    2   400.00
Chicken Wings      1   250.00
----------------------------
Subtotal:              650.00
GST (18%):             117.00
----------------------------
TOTAL:                 767.00
----------------------------
Payment: UPI
Thank you! Collect at counter.
============================
```

---

## 10. Security

### Kiosk Device Security

| Concern              | Mitigation                                               |
|----------------------|----------------------------------------------------------|
| System access        | Chrome `--kiosk` mode — no address bar, no alt+tab      |
| Unauthorized URLs    | Chrome `--app=` flag locks to single origin             |
| Device auth          | `X-Device-Token` header on every kiosk API request      |
| Token storage        | `localStorage` (device token set once at setup)         |
| Physical tamper      | Device in enclosure; USB ports locked if needed         |

### Backend Security

| Concern              | Mitigation                                               |
|----------------------|----------------------------------------------------------|
| Admin auth           | Flask-JWT-Extended (15min access + 30day refresh token) |
| Kiosk auth           | Per-device static token checked via decorator           |
| Transport            | HTTPS only (Nginx + Let's Encrypt)                      |
| SQL injection        | Flask-SQLAlchemy ORM parameterized queries              |
| Input validation     | Manual validation in service layer + Flask request checks|
| Rate limiting        | Nginx `limit_req` on payment + order endpoints          |
| CORS                 | Flask-CORS with explicit allowed origins                |
| Secrets              | python-dotenv `.env` — never hardcoded                  |
| File uploads         | Whitelist MIME types (image/jpeg, image/png); max 5MB   |

### Payment Security

| Concern              | Mitigation                                               |
|----------------------|----------------------------------------------------------|
| Webhook spoofing     | HMAC-SHA256 signature verified on every webhook         |
| Double processing    | Check payment status before updating (idempotent)       |
| Amount tampering     | Backend always recalculates total; JS total is display-only |

---

## 11. Error Handling & Resilience

### Kiosk Error Scenarios

| Scenario                  | User-Facing Message                              | JS Action                              |
|---------------------------|--------------------------------------------------|----------------------------------------|
| Network disconnected      | "Connection issue. Please try again."            | Retry fetch x3 with backoff, show modal|
| Payment timeout (5 min)   | "Payment not received. Please try again."        | Cancel order, return to `#welcome`     |
| Payment failed            | "Payment failed. Please try again."              | Navigate to `#cart`                    |
| Printer not connected     | "Receipt could not be printed. Note order #[X]" | Show order number large, log error     |
| Menu load failure         | "Menu is loading. Please wait."                  | Retry, use cached menu if available    |
| Item unavailable at order | "Some items are no longer available"            | Show which items, ask to remove        |

### Backend Resilience

- SQLAlchemy connection pool handles dropped DB connections
- Redis failure: catch exception, skip cache, query DB directly (menu cache miss = non-fatal)
- Webhook: idempotent — check current payment status before updating
- All error responses use consistent JSON format:
  ```json
  {"success": false, "error": {"code": "ITEM_UNAVAILABLE", "message": "Item X is currently unavailable"}}
  ```

---

## 12. Monitoring & Observability

### Metrics to Track

| Metric                      | How                                             |
|-----------------------------|-------------------------------------------------|
| Kiosk online/offline status | `last_heartbeat` timestamp in DB (< 60s = online)|
| Payment success rate        | `payments` table: success / total               |
| Order completion rate       | `orders` table: completed / created             |
| API response latency        | Nginx access log + optional Flask middleware    |
| Server errors (5xx)         | Nginx logs + Sentry Python SDK                  |
| Receipt print failures      | Kiosk JS POSTs error to `/api/v1/kiosk/logs`   |

### Recommended Tools

| Tool          | Purpose                                      |
|---------------|----------------------------------------------|
| Sentry        | Error tracking (Flask backend + JS frontend) |
| Nginx logs    | Access and error logs                        |
| Uptime Robot  | External uptime monitoring for API           |
| Grafana (optional) | Visualize custom metrics from DB        |

---

## 13. Scalability & Multi-Tenant Design

### Multi-Pub Architecture

Every DB record is scoped to a `pub_id`. A single backend serves all pubs.

```
Flask Backend
    |
    |──── Pub A (pub_id = uuid-a)
    |         ├── Kiosk 1 (device_token = tok-k1)
    |         ├── Kiosk 2 (device_token = tok-k2)
    |         └── Kiosk 3 (device_token = tok-k3)
    |
    |──── Pub B (pub_id = uuid-b)
    |         ├── Kiosk 1
    |         └── Kiosk 2
    |
    └──── Pub C ...
```

### Scaling Strategies

| Component    | Strategy                                                          |
|--------------|-------------------------------------------------------------------|
| Flask API    | Multiple Gunicorn workers; scale horizontally with Nginx LB       |
| Database     | Read replicas for reports; PgBouncer for connection pooling       |
| Cache        | Redis for menu caching — reduces DB reads significantly           |
| Static files | Nginx serves HTML/CSS/JS directly (bypasses Flask)                |
| Images       | Move from local disk to S3-compatible object storage for scale    |

---

## 14. Development Phases (MVP Roadmap)

### Phase 1 — Backend Core + Database
**Goal**: Runnable Flask API with all core endpoints and DB schema.

- [ ] Project setup (Flask, Flask-SQLAlchemy, Flask-Migrate, python-dotenv)
- [ ] Database models for all core tables
- [ ] `flask db init && flask db migrate && flask db upgrade`
- [ ] Menu CRUD API (admin + kiosk blueprints)
- [ ] Order creation service + API
- [ ] Admin auth (JWT login + refresh)
- [ ] Device registration + heartbeat endpoint
- [ ] Seed script (create test pub, kiosk, menu items)
- [ ] Docker + docker-compose (Flask + PostgreSQL + Redis)

**Done when**: `curl` against API returns correct menu, creates an order, authenticates admin.

---

### Phase 2 — Kiosk HTML/CSS/JS Frontend
**Goal**: Fully navigable kiosk app connected to real API.

- [ ] SPA shell (`index.html`, hash router in `app.js`)
- [ ] `api.js` fetch wrapper with `X-Device-Token` header
- [ ] `state.js` global state object
- [ ] Welcome Screen (with menu pre-fetch)
- [ ] Categories Screen
- [ ] Items Screen (grid, unavailable state)
- [ ] Item Detail Screen (qty selector)
- [ ] Cart Screen (real-time total calculation)
- [ ] Inactivity timeout → reset to Welcome
- [ ] Chrome kiosk mode launch script
- [ ] Error modal component

**Done when**: Customer can browse menu, manage cart, and submit an order end-to-end.

---

### Phase 3 — Payment Integration
**Goal**: Real UPI payments working end-to-end.

- [ ] Razorpay account + test API keys
- [ ] Flask: `payment_service.py` — initiate + webhook handling
- [ ] Flask webhook route + HMAC signature verification
- [ ] JS: Payment Screen with `qrcode.js` QR render
- [ ] JS: polling loop (3s interval)
- [ ] JS: countdown timer (5 min)
- [ ] JS: Payment Success Screen
- [ ] JS: timeout + cancellation flow

**Done when**: Razorpay test payment triggers order confirmation and screen advance.

---

### Phase 4 — Printer Integration
**Goal**: Automatic receipt printing after payment.

- [ ] Select and connect ESC/POS USB printer
- [ ] `print_server.py` local Flask print server
- [ ] `python-escpos` library integration
- [ ] JS `printer.js` — POST to `localhost:6789/print`
- [ ] Flask: `/orders/<id>` returns `receipt_data` field
- [ ] JS: Order Complete Screen
- [ ] Error handling for printer offline

**Done when**: Payment success automatically prints receipt on thermal printer.

---

### Phase 5 — Admin Dashboard
**Goal**: Fully functional web dashboard for pub managers.

- [ ] Admin SPA shell + hash router + auth guard
- [ ] Login screen + JWT storage
- [ ] Dashboard home (KPI cards)
- [ ] Menu categories management (CRUD)
- [ ] Menu items management (CRUD + image upload)
- [ ] Live orders view (10s auto-refresh, status update)
- [ ] Reports: daily / hourly / top items (Chart.js charts)
- [ ] Device monitoring
- [ ] Role-based access enforcement

**Done when**: Manager can add menu items, view orders, and see daily sales report.

---

### Phase 6 — Testing & Deployment
**Goal**: Production-ready system.

- [ ] End-to-end test (full customer order flow)
- [ ] Test payment timeout and cancellation paths
- [ ] Test printer failure fallback
- [ ] Dockerize Flask app with Gunicorn
- [ ] Deploy to cloud (compute instance + managed PostgreSQL + Redis)
- [ ] Configure Nginx (reverse proxy + HTTPS with Let's Encrypt)
- [ ] Sentry integration (Flask + JS)
- [ ] Uptime monitoring setup
- [ ] On-site kiosk hardware setup + Chrome kiosk launch configuration
- [ ] Smoke test in real pub environment

**Done when**: System completes real customer orders in production environment.

---

## 15. Future Features

| Feature                  | Description                                                   |
|--------------------------|---------------------------------------------------------------|
| Mobile ordering          | Customer scans QR at table, orders on their phone             |
| Table QR ordering        | Each table has a static QR linking to the menu                |
| Loyalty program          | Points per order, redeemable on future visits                 |
| Inventory management     | Track stock levels, auto-disable items when out of stock      |
| AI sales analytics       | Predict peak hours, recommend stocking decisions              |
| Multi-language support   | Menu and UI in regional languages                             |
| Staff app                | Mobile web app for staff to mark orders as served             |
| Kitchen display system   | Screen in kitchen showing live order queue                    |
| Tip / gratuity option    | Optional tip at payment screen                                |
| WebSocket live orders    | Replace polling with WebSocket push for admin + payment       |

---

## 16. Folder Structure (Full Project)

```
hotel-kiosk/
├── backend/                         # Python Flask backend
│   ├── app/
│   │   ├── __init__.py              # create_app factory
│   │   ├── config.py
│   │   ├── extensions.py
│   │   ├── models/
│   │   ├── api/
│   │   │   ├── kiosk/
│   │   │   ├── admin/
│   │   │   └── webhooks/
│   │   ├── services/
│   │   └── utils/
│   ├── migrations/
│   ├── static/
│   │   ├── kiosk/                   # Kiosk HTML/CSS/JS SPA
│   │   │   ├── index.html
│   │   │   ├── css/
│   │   │   ├── js/
│   │   │   ├── assets/
│   │   │   └── lib/
│   │   └── admin/                   # Admin HTML/CSS/JS SPA
│   │       ├── index.html
│   │       ├── css/
│   │       ├── js/
│   │       └── lib/
│   ├── tests/
│   ├── print_server.py              # Local ESC/POS print server (runs on kiosk machine)
│   ├── .env.example
│   ├── requirements.txt
│   ├── run.py
│   └── Dockerfile
├── docker-compose.yml               # Flask + PostgreSQL + Redis
├── nginx/
│   └── nginx.conf                   # Reverse proxy + HTTPS
└── SPEC.md                          # This document
```

---

## Summary

| Dimension          | Decision                                            |
|--------------------|-----------------------------------------------------|
| Kiosk UI           | HTML/CSS/JS SPA in Chrome kiosk mode                |
| Admin Dashboard    | HTML/CSS/JS SPA served by Flask                     |
| Backend            | Python + Flask + Gunicorn                           |
| ORM / Migrations   | Flask-SQLAlchemy + Flask-Migrate (Alembic)          |
| Database           | PostgreSQL + Redis                                  |
| Payments           | Razorpay (UPI + card)                               |
| Printing           | ESC/POS thermal via local Python print server       |
| Auth               | Flask-JWT-Extended (admin) + device token (kiosk)  |
| Hosting            | Cloud VM + Managed DB + Nginx                       |
| MVP Scope          | Menu → Cart → UPI Payment → Print → Admin Dashboard |
| Multi-tenant       | Yes — single backend, all data scoped by pub_id     |
