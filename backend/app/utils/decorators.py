"""Decorator phan quyen: moi route admin deu phai qua day o backend,
khong chi an nut o giao dien."""
from functools import wraps

from flask import jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from app.models import User


def admin_required(fn):
    """Yeu cau JWT hop le VA role == ADMIN. Tra 401 neu chua dang nhap,
    403 neu da dang nhap nhung khong phai admin."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        user = User.query.get(get_jwt_identity())
        if user is None:
            return jsonify({"error": "Nguoi dung khong ton tai"}), 401
        if user.role != "ADMIN":
            return jsonify({"error": "Can quyen admin"}), 403
        return fn(*args, **kwargs)

    return wrapper


def get_current_user():
    """Lay user tu JWT hien tai (None neu khong co / khong ton tai)."""
    try:
        verify_jwt_in_request()
    except Exception:
        return None
    return User.query.get(get_jwt_identity())
