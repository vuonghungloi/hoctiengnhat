"""Tai khoan: cap nhat ho so / doi mat khau (can JWT)."""
import re

from flask import Blueprint, jsonify
from sqlalchemy import func
from flask_jwt_extended import jwt_required, get_jwt_identity

from app import bcrypt
from app.models import User, db
from app.utils.helpers import err, get_json

bp = Blueprint("users", __name__, url_prefix="/api/v1/users")

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@bp.put("/profile")
@jwt_required()
def update_profile():
    user = User.query.get(get_jwt_identity())
    if user is None:
        return err("Nguoi dung khong ton tai", 401)
    data = get_json()
    if "full_name" in data:
        user.full_name = (data.get("full_name") or "").strip() or None
    if "email" in data:
        # QA-06: chuan hoa email ve chu thuong + kiem tra trung khong
        # phan biet hoa-thuong, giong luc dang ky.
        email = (data.get("email") or "").strip().lower()
        if not EMAIL_RE.match(email):
            return err("email khong hop le", 400)
        other = User.query.filter(func.lower(User.email) == email).first()
        if other is not None and other.id != user.id:
            return err("email da ton tai", 400)
        user.email = email
    # username va role KHONG cho doi qua API nay (tranh leo thang quyen)
    db.session.commit()
    return jsonify({"data": user.to_dict()}), 200


@bp.put("/password")
@jwt_required()
def change_password():
    user = User.query.get(get_jwt_identity())
    if user is None:
        return err("Nguoi dung khong ton tai", 401)
    data = get_json()
    old = data.get("old_password") or ""
    new = data.get("new_password") or ""
    if not bcrypt.check_password_hash(user.password_hash, old):
        return err("Mat khau cu khong dung", 401)
    if len(new) < 8:
        return err("Mat khau moi phai co it nhat 8 ky tu", 400)
    user.password_hash = bcrypt.generate_password_hash(new).decode("utf-8")
    db.session.commit()
    return jsonify({"data": {"message": "Doi mat khau thanh cong"}}), 200
