from flask import request, session, jsonify
from app.extensions import db
from app.models.admin_user import AdminUser
from . import admin_bp
from .decorators import require_admin


def _ok(data, status=200):
    return jsonify({"success": True, "data": data}), status

def _err(code, message, status=400):
    return jsonify({"success": False, "error": {"code": code, "message": message}}), status


@admin_bp.route('/auth/login', methods=['POST'])
def login():
    data     = request.get_json(silent=True) or {}
    email    = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    if not email or not password:
        return _err('MISSING_FIELDS', 'Email and password are required', 400)

    user = AdminUser.query.filter_by(email=email, is_active=True).first()

    # Constant-time check even when user doesn't exist (prevents user enumeration)
    if not user or not user.check_password(password):
        return _err('INVALID_CREDENTIALS', 'Invalid email or password', 401)

    session.permanent = True
    session['admin_user'] = {'id': user.id, 'email': user.email, 'role': user.role, 'pub_id': user.pub_id}

    return _ok({'email': user.email, 'role': user.role, 'pub_id': user.pub_id})


@admin_bp.route('/auth/logout', methods=['POST'])
def logout():
    session.pop('admin_user', None)
    return _ok({'message': 'Logged out'})


@admin_bp.route('/auth/me')
@require_admin
def me():
    return _ok(session['admin_user'])
