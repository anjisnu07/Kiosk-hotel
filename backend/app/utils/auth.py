from functools import wraps
from flask import request, jsonify, g
from app.services.device_service import get_kiosk_by_token

_DEV_TOKEN = 'dev-token'  # accepted only when FLASK_ENV=development


def device_token_required(f):
    """
    Validates X-Device-Token header against the kiosks table.
    Sets g.kiosk to the KioskDevice row on success.
    In development, also accepts the string 'dev-token' so the
    kiosk SPA works before a real token is seeded.
    """
    @wraps(f)
    def decorated(*args, **kwargs):
        from flask import current_app
        token = request.headers.get('X-Device-Token', '').strip()

        if not token:
            return _no_token()

        # Dev shortcut — allows browser testing without seeding a real token
        if current_app.debug and token == _DEV_TOKEN:
            g.kiosk = None   # routes must handle g.kiosk being None in dev
            return f(*args, **kwargs)

        kiosk = get_kiosk_by_token(token)
        if not kiosk:
            return _invalid_token()

        g.kiosk = kiosk
        return f(*args, **kwargs)

    return decorated


def _no_token():
    return jsonify({
        "success": False,
        "error": {"code": "NO_TOKEN", "message": "Device token required"},
    }), 401


def _invalid_token():
    return jsonify({
        "success": False,
        "error": {"code": "INVALID_TOKEN", "message": "Unrecognised device token"},
    }), 401
