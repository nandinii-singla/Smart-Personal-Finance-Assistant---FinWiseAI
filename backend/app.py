from flask import Flask, jsonify, request
from flask_cors import CORS

from config import Config
from extensions import db, jwt
from models import seed_categories
from routes.analysis import analysis_bp
from routes.auth import auth_bp
from routes.finance import finance_bp


def create_app(config=None):
    app = Flask(__name__)
    app.config.from_object(Config)
    if config:
        app.config.update(config)
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    db.init_app(app)
    jwt.init_app(app)

    app.register_blueprint(auth_bp)
    app.register_blueprint(finance_bp)
    app.register_blueprint(analysis_bp)

    @app.before_request
    def require_json_object():
        if request.method in {"POST", "PUT", "PATCH"} and request.is_json:
            payload = request.get_json(silent=True)
            if payload is not None and not isinstance(payload, dict):
                return jsonify(error="The JSON request body must be an object."), 400

    @app.get("/api/health")
    def health():
        return jsonify(status="ok", application="FinWise AI")

    with app.app_context():
        db.create_all()
        seed_categories()

    return app


app = create_app()


if __name__ == "__main__":
    app.run(debug=app.config.get("DEBUG", False), port=5000)
