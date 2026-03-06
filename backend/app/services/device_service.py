from datetime import datetime
from app.extensions import db
from app.models.kiosk_device import KioskDevice


def record_heartbeat(kiosk):
    """Update last_heartbeat timestamp for the given KioskDevice instance."""
    kiosk.last_heartbeat = datetime.utcnow()
    db.session.commit()


def get_kiosk_by_token(token):
    """Return KioskDevice for the given token, or None."""
    return KioskDevice.query.filter_by(device_token=token).first()
