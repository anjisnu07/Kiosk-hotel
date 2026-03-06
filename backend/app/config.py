import os
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()

class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-secret-fallback-change-in-prod')

    # Session cookie — signed by Flask using SECRET_KEY
    SESSION_COOKIE_HTTPONLY = True   # JS cannot read the cookie
    SESSION_COOKIE_SAMESITE = 'Lax' # Blocks CSRF from cross-site requests
    SESSION_COOKIE_SECURE   = False  # Set True behind HTTPS in production (Stage 7)
    PERMANENT_SESSION_LIFETIME = timedelta(hours=24)

    # Database
    SQLALCHEMY_DATABASE_URI        = os.getenv('DATABASE_URL', 'sqlite:///kiosk_dev.db')
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS      = {'pool_pre_ping': True}

class DevelopmentConfig(Config):
    DEBUG = True

class ProductionConfig(Config):
    DEBUG = False
    SESSION_COOKIE_SECURE = True

config = {
    'development': DevelopmentConfig,
    'production':  ProductionConfig,
    'default':     DevelopmentConfig,
}
