import re
import math

from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token, get_jwt_identity, jwt_required
from sqlalchemy import func

from extensions import db
from models import User

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = data.get("password", "")
    if not name or len(name) > 100 or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return jsonify(error="Enter a valid name and email address."), 400
    if not isinstance(password, str) or len(password) < 8:
        return jsonify(error="Password must be at least 8 characters."), 400
    if db.session.query(User.id).filter(func.lower(User.email) == email).first():
        return jsonify(error="An account with this email already exists."), 409
    user = User(name=name, email=email)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()
    return jsonify(user=user.to_dict(), access_token=create_access_token(identity=str(user.id))), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    password = data.get("password", "")
    user = User.query.filter(func.lower(User.email) == email).first()
    if not user or not isinstance(password, str) or not user.check_password(password):
        return jsonify(error="Email or password is incorrect."), 401
    return jsonify(user=user.to_dict(), access_token=create_access_token(identity=str(user.id)))


@auth_bp.get("/profile")
@jwt_required()
def profile():
    user = db.session.get(User, int(get_jwt_identity()))
    if user is None:
        return jsonify(error="User account not found."), 404
    return jsonify(user=user.to_dict())


@auth_bp.put("/profile")
@jwt_required()
def update_profile():
    user = db.session.get(User, int(get_jwt_identity()))
    if user is None:
        return jsonify(error="User account not found."), 404
    data = request.get_json(silent=True) or {}
    if "name" in data:
        name = str(data["name"]).strip()
        if not name or len(name) > 100:
            return jsonify(error="Name must be between 1 and 100 characters."), 400
        user.name = name
    if "monthly_income" in data:
        try:
            income = float(data["monthly_income"])
        except (TypeError, ValueError):
            return jsonify(error="Monthly income must be a non-negative number."), 400
        if not math.isfinite(income) or income < 0:
            return jsonify(error="Monthly income must be a non-negative number."), 400
        user.monthly_income = income
    db.session.commit()
    return jsonify(user=user.to_dict())
