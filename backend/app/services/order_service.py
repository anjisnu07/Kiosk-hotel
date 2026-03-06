from datetime import datetime
from app.extensions import db
from app.models.menu import MenuItem
from app.models.order import Order, OrderItem
from app.models.pub import Pub


def create_order(kiosk_id, pub_id, raw_items):
    """
    Validate items, calculate totals, persist order + order items.
    Returns the saved Order instance.
    Raises ValueError with a user-facing message on any validation failure.
    """
    if not raw_items:
        raise ValueError('Cart is empty')

    item_ids = [i['id'] for i in raw_items]

    # Load items from DB — must belong to this pub and be active
    db_items = MenuItem.query.filter(
        MenuItem.id.in_(item_ids),
        MenuItem.pub_id == pub_id,
        MenuItem.is_active == True,
    ).all()

    if len(db_items) != len(item_ids):
        found_ids = {i.id for i in db_items}
        missing   = [i for i in item_ids if i not in found_ids]
        raise ValueError(f"Item(s) not found: {', '.join(missing)}")

    unavailable = [i.name for i in db_items if not i.is_available]
    if unavailable:
        raise ValueError(f"Currently unavailable: {', '.join(unavailable)}")

    item_map = {i.id: i for i in db_items}
    qty_map  = {i['id']: int(i.get('qty', 1)) for i in raw_items}

    # Totals
    pub        = db.session.get(Pub, pub_id)
    subtotal   = sum(float(item_map[i].price) * qty_map[i] for i in item_ids)
    tax_rate   = float(pub.tax_percent) / 100
    tax_amount = round(subtotal * tax_rate, 2)
    total      = round(subtotal + tax_amount, 2)

    # Sequential order number per pub
    count        = Order.query.filter_by(pub_id=pub_id).count()
    order_number = str(count + 1).zfill(4)

    order = Order(
        pub_id       = pub_id,
        kiosk_id     = kiosk_id,
        order_number = order_number,
        status       = 'created',
        subtotal     = subtotal,
        tax_amount   = tax_amount,
        total_amount = total,
    )
    db.session.add(order)
    db.session.flush()  # get order.id without committing yet

    for item_id in item_ids:
        item = item_map[item_id]
        qty  = qty_map[item_id]
        db.session.add(OrderItem(
            order_id     = order.id,
            menu_item_id = item_id,
            item_name    = item.name,
            unit_price   = float(item.price),
            quantity     = qty,
            subtotal     = round(float(item.price) * qty, 2),
            emoji        = item.emoji,
        ))

    db.session.commit()
    return order


def build_receipt(order, pub, upi_id):
    """Build the receipt dict returned to the kiosk frontend."""
    return {
        'pub_name':     pub.name,
        'pub_address':  pub.address or '',
        'order_number': order.order_number,
        'paid_at':      order.paid_at.strftime('%d %b %Y, %I:%M %p') if order.paid_at else '',
        'items': [
            {
                'name':     i.item_name,
                'qty':      i.quantity,
                'price':    float(i.unit_price),
                'subtotal': float(i.subtotal),
            }
            for i in order.items
        ],
        'subtotal':  float(order.subtotal),
        'tax':       float(order.tax_amount),
        'tax_pct':   float(pub.tax_percent),
        'total':     float(order.total_amount),
        'method':    order.payment_method or 'upi',
        'upi_id':    upi_id,
    }
