import uuid
from datetime import datetime
from app.extensions import db


class MenuCategory(db.Model):
    __tablename__ = 'menu_categories'

    id            = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    pub_id        = db.Column(db.String(36), db.ForeignKey('pubs.id'), nullable=False)
    name          = db.Column(db.String(100), nullable=False)
    emoji         = db.Column(db.String(10), default='🍽️')
    display_order = db.Column(db.Integer, default=0)
    is_active     = db.Column(db.Boolean, default=True)
    created_at    = db.Column(db.DateTime, default=datetime.utcnow)

    items = db.relationship('MenuItem', backref='category', lazy=True,
                            order_by='MenuItem.display_order')

    def to_dict(self):
        return {
            'id':            self.id,
            'name':          self.name,
            'emoji':         self.emoji,
            'display_order': self.display_order,
            'is_active':     self.is_active,
        }


class MenuItem(db.Model):
    __tablename__ = 'menu_items'

    id            = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    category_id   = db.Column(db.String(36), db.ForeignKey('menu_categories.id'), nullable=False)
    pub_id        = db.Column(db.String(36), db.ForeignKey('pubs.id'), nullable=False)
    name          = db.Column(db.String(200), nullable=False)
    description   = db.Column(db.Text)
    price         = db.Column(db.Numeric(10, 2), nullable=False)
    emoji         = db.Column(db.String(10), default='🍽️')
    is_available  = db.Column(db.Boolean, default=True)
    is_active     = db.Column(db.Boolean, default=True)
    display_order = db.Column(db.Integer, default=0)
    created_at    = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at    = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id':           self.id,
            'category_id':  self.category_id,
            'name':         self.name,
            'description':  self.description,
            'price':        float(self.price),
            'emoji':        self.emoji,
            'is_available': self.is_available,
        }
