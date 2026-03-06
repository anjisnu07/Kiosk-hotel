from datetime import date
from flask import request, jsonify, session
from sqlalchemy import func
from app.extensions import db
from app.models.order import Order, OrderItem
from . import admin_bp
from .decorators import require_admin


def _ok(data, status=200):
    return jsonify({"success": True, "data": data}), status

def _pub_id():
    return session['admin_user']['pub_id']

# func.date() works on both SQLite and PostgreSQL via SQLAlchemy
PAID_STATUSES = ('payment_success', 'printed', 'served', 'completed')


@admin_bp.route('/reports/daily', methods=['GET'])
@require_admin
def daily_report():
    """Revenue and order count grouped by day. Default: last 30 days."""
    days = int(request.args.get('days', 30))

    rows = (db.session.query(
                func.date(Order.created_at).label('date'),
                func.count(Order.id).label('orders'),
                func.sum(Order.total_amount).label('revenue'),
            )
            .filter(
                Order.pub_id == _pub_id(),
                Order.status.in_(PAID_STATUSES),
            )
            .group_by(func.date(Order.created_at))
            .order_by(func.date(Order.created_at).desc())
            .limit(days)
            .all())

    return _ok([
        {
            'date':    str(r.date),
            'orders':  r.orders,
            'revenue': float(r.revenue or 0),
        }
        for r in rows
    ])


@admin_bp.route('/reports/hourly', methods=['GET'])
@require_admin
def hourly_report():
    """Order count and revenue by hour of day for a given date (default: today)."""
    date_str = request.args.get('date', str(date.today()))

    rows = (db.session.query(
                func.strftime('%H', Order.created_at).label('hour'),
                func.count(Order.id).label('orders'),
                func.sum(Order.total_amount).label('revenue'),
            )
            .filter(
                Order.pub_id == _pub_id(),
                Order.status.in_(PAID_STATUSES),
                func.date(Order.created_at) == date_str,
            )
            .group_by(func.strftime('%H', Order.created_at))
            .order_by('hour')
            .all())

    return _ok([
        {
            'hour':    int(r.hour),
            'orders':  r.orders,
            'revenue': float(r.revenue or 0),
        }
        for r in rows
    ])


@admin_bp.route('/reports/top-items', methods=['GET'])
@require_admin
def top_items():
    """Top N items by quantity sold. Filterable by date range."""
    date_from = request.args.get('date_from')
    date_to   = request.args.get('date_to')
    limit     = int(request.args.get('limit', 10))

    q = (db.session.query(
             OrderItem.item_name,
             func.sum(OrderItem.quantity).label('qty_sold'),
             func.sum(OrderItem.subtotal).label('revenue'),
         )
         .join(Order, Order.id == OrderItem.order_id)
         .filter(
             Order.pub_id == _pub_id(),
             Order.status.in_(PAID_STATUSES),
         ))

    if date_from:
        q = q.filter(func.date(Order.created_at) >= date_from)
    if date_to:
        q = q.filter(func.date(Order.created_at) <= date_to)

    rows = (q.group_by(OrderItem.item_name)
             .order_by(func.sum(OrderItem.quantity).desc())
             .limit(limit)
             .all())

    return _ok([
        {
            'name':     r.item_name,
            'qty_sold': int(r.qty_sold),
            'revenue':  float(r.revenue or 0),
        }
        for r in rows
    ])


@admin_bp.route('/reports/summary', methods=['GET'])
@require_admin
def summary():
    """Today's snapshot: total orders, revenue, avg order value."""
    today = str(date.today())

    row = (db.session.query(
               func.count(Order.id).label('orders'),
               func.sum(Order.total_amount).label('revenue'),
               func.avg(Order.total_amount).label('avg_value'),
           )
           .filter(
               Order.pub_id == _pub_id(),
               Order.status.in_(PAID_STATUSES),
               func.date(Order.created_at) == today,
           )
           .first())

    return _ok({
        'date':      today,
        'orders':    int(row.orders or 0),
        'revenue':   float(row.revenue or 0),
        'avg_value': round(float(row.avg_value or 0), 2),
    })
