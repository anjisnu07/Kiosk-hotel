import uuid
from datetime import datetime
from app.extensions import db


class Order(db.Model):
    __tablename__ = 'orders'

    id             = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    order_number   = db.Column(db.String(20), nullable=False)
    pub_id         = db.Column(db.String(36), db.ForeignKey('pubs.id'), nullable=False)
    kiosk_id       = db.Column(db.String(36), db.ForeignKey('kiosks.id'), nullable=False)
    status         = db.Column(db.String(30), default='created')
    subtotal       = db.Column(db.Numeric(10, 2), nullable=False)
    tax_amount     = db.Column(db.Numeric(10, 2), nullable=False)
    total_amount   = db.Column(db.Numeric(10, 2), nullable=False)
    payment_method = db.Column(db.String(50))
    paid_at        = db.Column(db.DateTime)
    created_at     = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at     = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    items   = db.relationship('OrderItem', backref='order', lazy=True)
    kiosk   = db.relationship('KioskDevice', foreign_keys=[kiosk_id])

    def to_dict(self, include_items=True):
        d = {
            'id':             self.id,
            'order_number':   self.order_number,
            'pub_id':         self.pub_id,
            'kiosk_id':       self.kiosk_id,
            'status':         self.status,
            'subtotal':       float(self.subtotal),
            'tax_amount':     float(self.tax_amount),
            'total_amount':   float(self.total_amount),
            'payment_method': self.payment_method,
            'paid_at':        self.paid_at.strftime('%d %b %Y, %I:%M %p') if self.paid_at else None,
            'created_at':     self.created_at.isoformat(),
        }
        if include_items:
            d['items'] = [i.to_dict() for i in self.items]
        return d


class OrderItem(db.Model):
    __tablename__ = 'order_items'

    id           = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    order_id     = db.Column(db.String(36), db.ForeignKey('orders.id'), nullable=False)
    menu_item_id = db.Column(db.String(36), db.ForeignKey('menu_items.id'), nullable=False)
    item_name    = db.Column(db.String(200), nullable=False)   # snapshot at order time
    unit_price   = db.Column(db.Numeric(10, 2), nullable=False)
    quantity     = db.Column(db.Integer, nullable=False)
    subtotal     = db.Column(db.Numeric(10, 2), nullable=False)
    emoji        = db.Column(db.String(10))

    def to_dict(self):
        return {
            'id':           self.id,
            'menu_item_id': self.menu_item_id,
            'name':         self.item_name,
            'price':        float(self.unit_price),
            'qty':          self.quantity,
            'subtotal':     float(self.subtotal),
            'emoji':        self.emoji,
        }
