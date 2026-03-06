import uuid
from datetime import datetime, timedelta
from app.extensions import db


class KioskDevice(db.Model):
    __tablename__ = 'kiosks'

    id              = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    pub_id          = db.Column(db.String(36), db.ForeignKey('pubs.id'), nullable=False)
    device_name     = db.Column(db.String(100), nullable=False)
    device_token    = db.Column(db.Text, nullable=False, unique=True)
    location        = db.Column(db.String(100))   # e.g. "Entrance", "Bar"
    last_heartbeat  = db.Column(db.DateTime)
    created_at      = db.Column(db.DateTime, default=datetime.utcnow)

    @property
    def status(self):
        if not self.last_heartbeat:
            return 'offline'
        if datetime.utcnow() - self.last_heartbeat > timedelta(seconds=90):
            return 'offline'
        return 'online'

    def to_dict(self):
        return {
            'id':             self.id,
            'pub_id':         self.pub_id,
            'device_name':    self.device_name,
            'location':       self.location,
            'status':         self.status,
            'last_heartbeat': self.last_heartbeat.isoformat() if self.last_heartbeat else None,
        }
