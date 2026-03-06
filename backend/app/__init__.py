import os
from flask import Flask, send_from_directory
from flask_cors import CORS
from .config import config
from .extensions import db, migrate


def create_app(env=None):
    env = env or os.getenv('FLASK_ENV', 'development')

    # Resolve the static folder to backend/static (one level up from app/)
    base_dir   = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    static_dir = os.path.join(base_dir, 'static')

    app = Flask(
        __name__,
        static_folder=static_dir,
        static_url_path='/static',
    )
    app.config.from_object(config.get(env, config['default']))

    CORS(app)

    # ------------------------------------------------------------------ #
    # Extensions                                                           #
    # ------------------------------------------------------------------ #
    db.init_app(app)
    migrate.init_app(app, db)

    # ------------------------------------------------------------------ #
    # Import models so Flask-Migrate can detect them                       #
    # ------------------------------------------------------------------ #
    with app.app_context():
        from .models import pub, kiosk_device, menu, order, payment, admin_user  # noqa: F401

    # ------------------------------------------------------------------ #
    # Register blueprints                                                  #
    # ------------------------------------------------------------------ #
    from .api.kiosk  import kiosk_bp
    from .api.admin  import admin_bp
    app.register_blueprint(kiosk_bp)
    app.register_blueprint(admin_bp)

    # ------------------------------------------------------------------ #
    # Serve the Kiosk SPA                                                  #
    # ------------------------------------------------------------------ #
    @app.route('/')
    @app.route('/kiosk')
    @app.route('/kiosk/')
    def serve_kiosk():
        return send_from_directory(os.path.join(static_dir, 'kiosk'), 'index.html')

    @app.route('/kiosk/<path:_path>')
    def serve_kiosk_assets(_path):
        kiosk_dir = os.path.join(static_dir, 'kiosk')
        full = os.path.join(kiosk_dir, _path)
        if os.path.isfile(full):
            return send_from_directory(kiosk_dir, _path)
        return send_from_directory(kiosk_dir, 'index.html')

    # ------------------------------------------------------------------ #
    # Serve the Admin SPA                                                  #
    # ------------------------------------------------------------------ #
    @app.route('/admin')
    @app.route('/admin/')
    def serve_admin():
        return send_from_directory(os.path.join(static_dir, 'admin'), 'index.html')

    @app.route('/admin/<path:_path>')
    def serve_admin_assets(_path):
        admin_dir = os.path.join(static_dir, 'admin')
        full = os.path.join(admin_dir, _path)
        if os.path.isfile(full):
            return send_from_directory(admin_dir, _path)
        return send_from_directory(admin_dir, 'index.html')

    return app
