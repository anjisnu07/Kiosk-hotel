import os
import time
from datetime import datetime

from flask import jsonify, request, g
from sqlalchemy import func

from . import kiosk_bp
from app.extensions import db
from app.models.pub import Pub
from app.models.menu import MenuCategory, MenuItem
from app.models.order import Order, OrderItem
from app.models.payment import Payment
from app.services.order_service import create_order, build_receipt
from app.services.device_service import record_heartbeat
from app.utils.auth import device_token_required

# ---------------------------------------------------------------------------
# UPI configuration  (read from .env, set in Stage 4 via Razorpay)
# ---------------------------------------------------------------------------
UPI_ID   = os.getenv('UPI_ID',   'royanjisnu78@oksbi')
UPI_NAME = os.getenv('UPI_NAME', 'The+Crown+Pub')


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def ok(data, status=200):
    return jsonify({"success": True, "data": data}), status

def err(code, message, status=400):
    return jsonify({"success": False, "error": {"code": code, "message": message}}), status

def _get_pub():
    """Return the pub for the current kiosk (or the first active pub in dev)."""
    if g.kiosk:
        return db.session.get(Pub, g.kiosk.pub_id)
    # dev-token path: use first active pub
    return Pub.query.filter_by(is_active=True).first()

def _get_pub_id():
    pub = _get_pub()
    return pub.id if pub else None


# ---------------------------------------------------------------------------
# Pub config
# ---------------------------------------------------------------------------

@kiosk_bp.route('/pub/config')
@device_token_required
def pub_config():
    pub = _get_pub()
    if not pub:
        return err('NOT_CONFIGURED', 'Pub not set up yet', 503)
    return ok(pub.to_dict())


# ---------------------------------------------------------------------------
# Menu
# ---------------------------------------------------------------------------

@kiosk_bp.route('/menu')
@device_token_required
def get_full_menu():
    pub = _get_pub()
    if not pub:
        return err('NOT_CONFIGURED', 'Pub not set up yet', 503)

    categories = (MenuCategory.query
                  .filter_by(pub_id=pub.id, is_active=True)
                  .order_by(MenuCategory.display_order)
                  .all())

    items = (MenuItem.query
             .filter_by(pub_id=pub.id, is_active=True)
             .order_by(MenuItem.display_order)
             .all())

    return ok({
        "pub":        pub.to_dict(),
        "categories": [c.to_dict() for c in categories],
        "items":      [i.to_dict() for i in items],
    })


@kiosk_bp.route('/menu/categories')
@device_token_required
def get_categories():
    pub_id = _get_pub_id()
    cats = (MenuCategory.query
            .filter_by(pub_id=pub_id, is_active=True)
            .order_by(MenuCategory.display_order)
            .all())
    return ok([c.to_dict() for c in cats])


@kiosk_bp.route('/menu/categories/<cat_id>/items')
@device_token_required
def get_items(cat_id):
    pub_id = _get_pub_id()
    items = (MenuItem.query
             .filter_by(category_id=cat_id, pub_id=pub_id, is_active=True)
             .order_by(MenuItem.display_order)
             .all())
    return ok([i.to_dict() for i in items])


# ---------------------------------------------------------------------------
# Orders
# ---------------------------------------------------------------------------

@kiosk_bp.route('/orders', methods=['POST'])
@device_token_required
def create_order_route():
    pub = _get_pub()
    if not pub:
        return err('NOT_CONFIGURED', 'Pub not set up yet', 503)

    kiosk_id = g.kiosk.id if g.kiosk else 'dev-kiosk'
    data      = request.get_json(silent=True) or {}
    raw_items = data.get('items', [])

    try:
        order = create_order(kiosk_id, pub.id, raw_items)
    except ValueError as e:
        return err('VALIDATION_ERROR', str(e), 400)

    receipt = build_receipt(order, pub, UPI_ID)
    return ok({**order.to_dict(), 'receipt_data': receipt}, 201)


@kiosk_bp.route('/orders/<order_id>')
@device_token_required
def get_order(order_id):
    order = db.session.get(Order, order_id)
    if not order:
        return err('ORDER_NOT_FOUND', 'Order not found', 404)

    pub     = db.session.get(Pub, order.pub_id)
    receipt = build_receipt(order, pub, UPI_ID)
    return ok({**order.to_dict(), 'receipt_data': receipt})


@kiosk_bp.route('/orders/<order_id>/cancel', methods=['PATCH'])
@device_token_required
def cancel_order(order_id):
    order = db.session.get(Order, order_id)
    if not order:
        return err('ORDER_NOT_FOUND', 'Order not found', 404)
    if order.status in ('payment_success', 'completed'):
        return err('INVALID_STATE', 'Cannot cancel a paid order', 400)

    order.status = 'cancelled'
    # Cancel any pending payment record too
    if order.payment and order.payment.status == 'pending':
        order.payment.status = 'cancelled'
    db.session.commit()
    return ok({"id": order_id, "status": "cancelled"})


# ---------------------------------------------------------------------------
# Payments
# ---------------------------------------------------------------------------

@kiosk_bp.route('/payments/initiate', methods=['POST'])
@device_token_required
def initiate_payment():
    data     = request.get_json(silent=True) or {}
    order_id = data.get('order_id')

    order = db.session.get(Order, order_id)
    if not order:
        return err('ORDER_NOT_FOUND', 'Order not found', 404)
    if order.status not in ('created', 'payment_pending'):
        return err('INVALID_STATE', 'Order cannot accept payment in current state', 400)

    # Create or reuse a Payment row
    payment = order.payment
    if not payment:
        payment = Payment(
            order_id         = order.id,
            gateway_order_id = f'mock_gw_{order.id[:8]}',
            amount           = float(order.total_amount),
            currency         = 'INR',
            status           = 'pending',
            upi_id           = UPI_ID,
        )
        db.session.add(payment)

    order.status = 'payment_pending'
    db.session.commit()

    amount = float(order.total_amount)
    qr_str = (
        f"upi://pay?pa={UPI_ID}"
        f"&pn={UPI_NAME}"
        f"&am={amount:.2f}"
        f"&cu=INR"
        f"&tn=Order%23{order.order_number}"
    )

    return ok({
        "gateway_order_id": payment.gateway_order_id,
        "qr_string":        qr_str,
        "amount":           amount,
        "order_number":     order.order_number,
        "upi_id":           UPI_ID,
    })


@kiosk_bp.route('/payments/<order_id>/status')
@device_token_required
def payment_status(order_id):
    order = db.session.get(Order, order_id)
    if not order:
        return err('ORDER_NOT_FOUND', 'Order not found', 404)

    payment = order.payment
    elapsed = 0
    if payment:
        elapsed = round((datetime.utcnow() - payment.created_at).total_seconds(), 1)

    return ok({"status": order.status, "elapsed": elapsed})


@kiosk_bp.route('/payments/<order_id>/confirm', methods=['POST'])
@device_token_required
def confirm_payment(order_id):
    """
    Manual confirmation — customer taps 'I Have Paid'.
    Replaced in Stage 4 by the Razorpay webhook which calls this automatically.
    """
    order = db.session.get(Order, order_id)
    if not order:
        return err('ORDER_NOT_FOUND', 'Order not found', 404)
    if order.status not in ('payment_pending', 'created'):
        return err('INVALID_STATE', f'Order is already {order.status}', 400)

    now                  = datetime.utcnow()
    order.status         = 'payment_success'
    order.payment_method = 'upi'
    order.paid_at        = now

    if order.payment:
        order.payment.status  = 'success'
        order.payment.method  = 'upi'
        order.payment.paid_at = now
    db.session.commit()

    pub     = db.session.get(Pub, order.pub_id)
    receipt = build_receipt(order, pub, UPI_ID)

    return ok({
        "status":       "payment_success",
        "order_number": order.order_number,
        "paid_at":      order.paid_at.strftime('%d %b %Y, %I:%M %p'),
        "receipt_data": receipt,
    })


# ---------------------------------------------------------------------------
# Device heartbeat
# ---------------------------------------------------------------------------

@kiosk_bp.route('/device/heartbeat', methods=['POST'])
@device_token_required
def heartbeat():
    if g.kiosk:
        record_heartbeat(g.kiosk)
    return ok({"alive": True})
