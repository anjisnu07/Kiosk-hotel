import uuid
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash
from app.extensions import db


class AdminUser(db.Model):
    __tablename__ = 'admin_users'

    id         = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    pub_id     = db.Column(db.String(36), db.ForeignKey('pubs.id'), nullable=True)
    email      = db.Column(db.String(200), unique=True, nullable=False)
    _password  = db.Column('password', db.Text, nullable=False)
    role       = db.Column(db.String(20), default='manager')  # admin | manager
    is_active  = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    @property
    def password(self):
        raise AttributeError('password is write-only')

    @password.setter
    def password(self, raw):
        self._password = generate_password_hash(raw)

    def check_password(self, raw):
        return check_password_hash(self._password, raw)

    def to_dict(self):
        return {
            'id':       self.id,
            'email':    self.email,
            'role':     self.role,
            'pub_id':   self.pub_id,
        }
