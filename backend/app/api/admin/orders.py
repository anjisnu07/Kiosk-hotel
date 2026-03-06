from flask import request, jsonify, session
from app.extensions import db
from app.models.order import Order
from . import admin_bp
from .decorators import require_admin


def _ok(data, status=200):
    return jsonify({"success": True, "data": data}), status

def _err(code, message, status=400):
    return jsonify({"success": False, "error": {"code": code, "message": message}}), status

def _pub_id():
    return session['admin_user']['pub_id']


VALID_STATUSES = {
    'created', 'payment_pending', 'payment_success',
    'printed', 'served', 'completed', 'cancelled',
}


@admin_bp.route('/orders', methods=['GET'])
@require_admin
def list_orders():
    q = Order.query.filter_by(pub_id=_pub_id())

    status = request.args.get('status')
    if status:
        q = q.filter(Order.status == status)

    date_str = request.args.get('date')   # YYYY-MM-DD
    if date_str:
        q = q.filter(db.func.date(Order.created_at) == date_str)

    kiosk_id = request.args.get('kiosk_id')
    if kiosk_id:
        q = q.filter(Order.kiosk_id == kiosk_id)

    page     = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 50))
    paginated = q.order_by(Order.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )

    return _ok({
        'orders':   [o.to_dict(include_items=False) for o in paginated.items],
        'total':    paginated.total,
        'page':     page,
        'pages':    paginated.pages,
        'per_page': per_page,
    })


@admin_bp.route('/orders/<order_id>', methods=['GET'])
@require_admin
def get_order(order_id):
    order = Order.query.filter_by(id=order_id, pub_id=_pub_id()).first()
    if not order:
        return _err('NOT_FOUND', 'Order not found', 404)
    return _ok(order.to_dict(include_items=True))


@admin_bp.route('/orders/<order_id>/status', methods=['PATCH'])
@require_admin
def update_order_status(order_id):
    order = Order.query.filter_by(id=order_id, pub_id=_pub_id()).first()
    if not order:
        return _err('NOT_FOUND', 'Order not found', 404)

    data       = request.get_json(silent=True) or {}
    new_status = data.get('status', '').strip()

    if new_status not in VALID_STATUSES:
        return _err('INVALID_STATUS', f'Status must be one of: {", ".join(sorted(VALID_STATUSES))}', 400)

    order.status = new_status
    db.session.commit()
    return _ok({'id': order_id, 'status': new_status})
