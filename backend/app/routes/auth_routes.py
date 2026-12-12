"""Auth: dang ky / dang nhap / dang xuat / thong tin tai khoan (JWT)."""
import re

from flask import Blueprint, jsonify
from sqlalchemy import func, or_
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity

from app import bcrypt
from app.models import User, db
from app.utils.helpers import err, get_json

bp = Blueprint("auth", __name__, url_prefix="/api/v1/auth")

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _validate_register(data):
    username = (data.get("username") or "").strip()
    email = (data.get("email") or "").strip()
    password = data.get("password") or ""
    if len(username) < 3:
        return "username phai co it nhat 3 ky tu"
    if not EMAIL_RE.match(email):
        return "email khong hop le"
    if len(password) < 8:
        return "password phai co it nhat 8 ky tu"
    return None


@bp.post("/register")
def register():
    data = get_json()
    msg = _validate_register(data)
    if msg:
        return err(msg, 400)
    username = data["username"].strip()
    # QA-06: username/email duy nhat KHONG phan biet hoa-thuong
    # (ADMIN / ADMIN@N5.LOCAL khong duoc trung voi tai khoan admin).
    # Email luu dang chu thuong de so sanh nhat quan.
    email = data["email"].strip().lower()
    if User.query.filter(func.lower(User.username) == username.lower()).first():
        return err("username da ton tai", 400)
    if User.query.filter(func.lower(User.email) == email).first():
        return err("email da ton tai", 400)
    user = User(
        username=username,
        email=email,
        password_hash=bcrypt.generate_password_hash(data["password"]).decode("utf-8"),
        full_name=(data.get("full_name") or "").strip() or None,
        role="USER",  # dang ky thuong khong bao gio duoc tu gan ADMIN
    )
    db.session.add(user)
    db.session.commit()
    token = create_access_token(identity=str(user.id))
    return jsonify({"data": user.to_dict(), "access_token": token}), 201


@bp.post("/login")
def login():
    data = get_json()
    login_id = (data.get("username") or data.get("email") or "").strip()
    password = data.get("password") or ""
    if not login_id or not password:
        return err("Thieu username/email hoac password", 400)
    # Cho phep dang nhap bang username hoac email, khong phan biet
    # hoa-thuong (QA-06): ADMIN, Admin@n5.local... deu dang nhap duoc.
    lowered = login_id.lower()
    user = User.query.filter(
        or_(func.lower(User.username) == lowered,
            func.lower(User.email) == lowered)
    ).first()
    if user is None or not bcrypt.check_password_hash(user.password_hash, password):
        return err("Sai ten dang nhap hoac mat khau", 401)
    if user.status != "active":
        return err("Tai khoan da bi khoa", 403)
    token = create_access_token(identity=str(user.id))
    return jsonify({"data": user.to_dict(), "access_token": token}), 200


@bp.post("/logout")
def logout():
    # JWT stateless: server khong luu session nen khong co gi de huy.
    # Client chi can xoa access_token da luu (localStorage). Neu sau nay can
    # thu hoi token that su, se them blocklist (bang revoked_tokens).
    return jsonify({"data": {"message": "Da dang xuat. Hay xoa access_token o phia client."}}), 200


@bp.get("/me")
@jwt_required()
def me():
    user = User.query.get(get_jwt_identity())
    if user is None:
        return err("Nguoi dung khong ton tai", 401)
    return jsonify({"data": user.to_dict()}), 200
