import uuid
from datetime import datetime
from app.extensions import db


class Payment(db.Model):
    __tablename__ = 'payments'

    id                 = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    order_id           = db.Column(db.String(36), db.ForeignKey('orders.id'), nullable=False, unique=True)
    gateway_order_id   = db.Column(db.String(100))   # Razorpay order ID (Stage 4)
    gateway_payment_id = db.Column(db.String(100))   # Razorpay payment ID (Stage 4)
    gateway_signature  = db.Column(db.Text)           # Razorpay HMAC signature (Stage 4)
    amount             = db.Column(db.Numeric(10, 2), nullable=False)
    currency           = db.Column(db.String(10), default='INR')
    status             = db.Column(db.String(20), default='pending')  # pending | success | failed
    method             = db.Column(db.String(50))    # upi | card | etc.
    upi_id             = db.Column(db.String(100))
    paid_at            = db.Column(db.DateTime)
    created_at         = db.Column(db.DateTime, default=datetime.utcnow)

    order = db.relationship('Order', backref=db.backref('payment', uselist=False))

    def to_dict(self):
        return {
            'id':                 self.id,
            'order_id':           self.order_id,
            'gateway_order_id':   self.gateway_order_id,
            'gateway_payment_id': self.gateway_payment_id,
            'amount':             float(self.amount),
            'currency':           self.currency,
            'status':             self.status,
            'method':             self.method,
            'upi_id':             self.upi_id,
            'paid_at':            self.paid_at.isoformat() if self.paid_at else None,
        }
