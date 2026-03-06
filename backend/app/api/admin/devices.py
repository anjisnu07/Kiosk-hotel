import secrets
from flask import request, jsonify, session
from app.extensions import db
from app.models.kiosk_device import KioskDevice
from . import admin_bp
from .decorators import require_admin, require_role


def _ok(data, status=200):
    return jsonify({"success": True, "data": data}), status

def _err(code, message, status=400):
    return jsonify({"success": False, "error": {"code": code, "message": message}}), status

def _pub_id():
    return session['admin_user']['pub_id']


@admin_bp.route('/devices', methods=['GET'])
@require_admin
def list_devices():
    devices = (KioskDevice.query
               .filter_by(pub_id=_pub_id())
               .order_by(KioskDevice.created_at)
               .all())
    return _ok([d.to_dict() for d in devices])


@admin_bp.route('/devices', methods=['POST'])
@require_role('admin')
def register_device():
    data        = request.get_json(silent=True) or {}
    device_name = (data.get('device_name') or '').strip()
    if not device_name:
        return _err('MISSING_FIELDS', 'Device name is required', 400)

    token  = secrets.token_hex(32)
    device = KioskDevice(
        pub_id      = _pub_id(),
        device_name = device_name,
        device_token= token,
        location    = (data.get('location') or '').strip(),
    )
    db.session.add(device)
    db.session.commit()

    result = device.to_dict()
    result['device_token'] = token  # returned once — never retrievable again
    return _ok(result, 201)


@admin_bp.route('/devices/<device_id>', methods=['DELETE'])
@require_role('admin')
def delete_device(device_id):
    device = KioskDevice.query.filter_by(id=device_id, pub_id=_pub_id()).first()
    if not device:
        return _err('NOT_FOUND', 'Device not found', 404)
    db.session.delete(device)
    db.session.commit()
    return _ok({'id': device_id, 'deleted': True})
