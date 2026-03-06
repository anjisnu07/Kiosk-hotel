from flask import Blueprint

kiosk_bp = Blueprint('kiosk', __name__, url_prefix='/api/v1/kiosk')

from . import routes  # noqa: F401, E402
