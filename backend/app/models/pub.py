import uuid
from datetime import datetime
from app.extensions import db


class Pub(db.Model):
    __tablename__ = 'pubs'

    id          = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name        = db.Column(db.String(200), nullable=False)
    address     = db.Column(db.Text)
    phone       = db.Column(db.String(20))
    logo_url    = db.Column(db.Text)
    tax_percent = db.Column(db.Numeric(5, 2), default=18.0)
    currency    = db.Column(db.String(10), default='INR')
    is_active   = db.Column(db.Boolean, default=True)
    created_at  = db.Column(db.DateTime, default=datetime.utcnow)

    categories  = db.relationship('MenuCategory', backref='pub', lazy=True)
    kiosks      = db.relationship('KioskDevice',  backref='pub', lazy=True)

    def to_dict(self):
        return {
            'id':              self.id,
            'name':            self.name,
            'address':         self.address,
            'phone':           self.phone,
            'logo_url':        self.logo_url,
            'tax_percent':     float(self.tax_percent),
            'currency_symbol': '₹',
        }
