"""App factory - Japanese N5 Learning backend."""
import os

from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_bcrypt import Bcrypt
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate

from app.models import db
from config import Config

bcrypt = Bcrypt()
jwt = JWTManager()
migrate = Migrate()


def create_app(config_class=Config):
    load_dotenv()  # doc .env neu co (dev); production dung bien moi truong that
    app = Flask(__name__, instance_relative_config=True)
    app.config.from_object(config_class)

    # Dam bao thu muc instance ton tai (noi dat file SQLite mac dinh)
    os.makedirs(app.instance_path, exist_ok=True)

    db.init_app(app)
    bcrypt.init_app(app)
    jwt.init_app(app)
    migrate.init_app(app, db)
    # Frontend React se chay o domain/port khac -> bat CORS.
    # Production: dat CORS_ORIGINS (cach nhau bang dau phay) bang domain
    # that cua frontend tren Cloudflare Pages, vd
    # https://japanese-n5.pages.dev. Khong dat thi mac dinh mo rong
    # (chi dung cho dev local).
    cors_origins = os.environ.get("CORS_ORIGINS")
    if cors_origins:
        CORS(app, origins=[o.strip() for o in cors_origins.split(",") if o.strip()])
    else:
        CORS(app)

    from app.routes import (
        auth_routes,
        alphabet_routes,
        exam_routes,
        grammar_routes,
        kanji_routes,
        lesson_routes,
        listening_routes,
        progress_routes,
        user_routes,
        vocabulary_routes,
    )

    app.register_blueprint(auth_routes.bp)
    app.register_blueprint(user_routes.bp)
    app.register_blueprint(lesson_routes.bp)
    app.register_blueprint(alphabet_routes.bp)
    app.register_blueprint(vocabulary_routes.bp)
    app.register_blueprint(grammar_routes.bp)
    app.register_blueprint(kanji_routes.bp)
    app.register_blueprint(exam_routes.bp)
    app.register_blueprint(listening_routes.bp)
    app.register_blueprint(progress_routes.bp)

    @app.get("/api/v1/health")
    def health():
        return jsonify({"status": "ok", "service": "japanese-n5-backend"}), 200

    # Error handler JSON thong nhat (thay vi trang HTML mac dinh cua Flask)
    @app.errorhandler(404)
    def not_found(_e):
        return jsonify({"error": "Khong tim thay tai nguyen"}), 404

    @app.errorhandler(405)
    def method_not_allowed(_e):
        return jsonify({"error": "Method khong duoc ho tro"}), 405

    @jwt.unauthorized_loader
    def _jwt_missing(_reason):
        return jsonify({"error": "Thieu token dang nhap"}), 401

    @jwt.invalid_token_loader
    def _jwt_invalid(_reason):
        return jsonify({"error": "Token khong hop le"}), 401

    @jwt.expired_token_loader
    def _jwt_expired(_jwt_header, _jwt_payload):
        return jsonify({"error": "Token da het han, vui long dang nhap lai"}), 401

    return app
