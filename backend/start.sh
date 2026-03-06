#!/bin/bash
# ============================================================
#  Hotel Kiosk — one-command startup
#  Works on a fresh clone with no prior setup.
#
#  Usage:
#    cd backend
#    bash start.sh
#
#  What it does on first run:
#    1. Creates a Python virtual environment
#    2. Installs all dependencies from requirements.txt
#    3. Copies .env.example to .env  (if .env is missing)
#    4. Runs database migrations     (creates all tables)
#    5. Seeds the database           (pub, menu, admin user, kiosk token)
#    6. Starts the Flask dev server
# ============================================================

set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# ── 1. Virtual environment ───────────────────────────────────
if [ ! -d "venv" ]; then
  echo "[setup] Creating virtual environment..."
  python3 -m venv venv
fi

# ── 2. Dependencies ──────────────────────────────────────────
echo "[setup] Installing dependencies..."
venv/bin/pip install -r requirements.txt -q
echo "[setup] Dependencies ready."

# ── 3. .env file ─────────────────────────────────────────────
if [ ! -f ".env" ]; then
  echo "[setup] .env not found — copying from .env.example"
  cp .env.example .env
  echo "[setup] IMPORTANT: Edit .env and set your real UPI_ID and SECRET_KEY before going live."
  echo ""
fi

# ── 4. Database migrations ───────────────────────────────────
echo "[setup] Running database migrations..."
FLASK_APP=run.py venv/bin/flask db upgrade
echo "[setup] Migrations done."

# ── 5. Seed (only if DB is empty) ────────────────────────────
DB_SEEDED=$(FLASK_APP=run.py venv/bin/python -c "
from app import create_app
from app.models.pub import Pub
app = create_app()
with app.app_context():
    print('yes' if Pub.query.first() else 'no')
" 2>/dev/null)

if [ "$DB_SEEDED" = "no" ]; then
  echo "[setup] Seeding database with pub, menu, admin user and kiosk device..."
  venv/bin/python seed.py
  echo ""
  echo "  !! Save the device token above, then paste it in the kiosk browser console:"
  echo "     localStorage.setItem('device_token', '<token>')"
  echo ""
else
  echo "[setup] Database already seeded — skipping."
fi

# ── 6. Start server ──────────────────────────────────────────
echo ""
echo "  ┌──────────────────────────────────────────────┐"
echo "  │   The Crown Pub — Kiosk Platform             │"
echo "  │                                              │"
echo "  │   Kiosk:  http://localhost:5000/kiosk        │"
echo "  │   Admin:  http://localhost:5000/admin        │"
echo "  │                                              │"
echo "  │   Admin login: admin@pub.com / admin123      │"
echo "  └──────────────────────────────────────────────┘"
echo ""

FLASK_APP=run.py FLASK_ENV=development venv/bin/python run.py
