from functools import wraps
from flask import session, jsonify


def require_admin(f):
    """Protect a route — 401 if no valid session."""
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get('admin_user'):
            return jsonify({
                "success": False,
                "error": {"code": "UNAUTHORIZED", "message": "Login required"},
            }), 401
        return f(*args, **kwargs)
    return decorated


def require_role(*roles):
    """Protect a route — 403 if logged-in user's role is not in *roles."""
    def decorator(f):
        @wraps(f)
        def decorated(*args, **kwargs):
            user = session.get('admin_user')
            if not user:
                return jsonify({
                    "success": False,
                    "error": {"code": "UNAUTHORIZED", "message": "Login required"},
                }), 401
            if user.get('role') not in roles:
                return jsonify({
                    "success": False,
                    "error": {"code": "FORBIDDEN", "message": "Insufficient permissions for this action"},
                }), 403
            return f(*args, **kwargs)
        return decorated
    return decorator
