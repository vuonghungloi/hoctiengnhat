"""Cau hinh ung dung Japanese N5 Learning.

QUAN TRONG (rut kinh nghiem tu du an quan ly sach Flask truoc do):
- SECRET_KEY / JWT_SECRET_KEY KHONG duoc hard-code gia tri that trong file nay.
  Chung chi lay tu bien moi truong; gia tri mac dinh ben duoi chi dung de chay
  dev tren may ca nhan, tuyet doi khong dung cho production.
- DATABASE_URL mac dinh la SQLite (chay ngay, khong can cai Postgres).
  Khi deploy (Supabase/Render) thi dat DATABASE_URL=postgresql://... la xong,
  model SQLAlchemy khong can doi.
"""
import os

BASE_DIR = os.path.abspath(os.path.dirname(__file__))


def _database_uri():
    """Chuan hoa DATABASE_URL truoc khi dua cho SQLAlchemy.

    Supabase / Render co the cap URL dang ``postgres://`` hoac
    ``postgresql://``. SQLAlchemy 2 + psycopg3 chi hieu
    ``postgresql+psycopg://`` (``postgres://`` bao loi
    NoSuchModuleError, da kiem chung). SQLite mac dinh giu nguyen.
    """
    url = os.environ.get("DATABASE_URL")
    if not url:
        return "sqlite:///" + os.path.join(BASE_DIR, "instance", "japanese_n5.db")
    if url.startswith("postgres://"):
        url = "postgresql+psycopg://" + url[len("postgres://"):]
    elif url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-only-secret-key-change-me")
    JWT_SECRET_KEY = os.environ.get(
        "JWT_SECRET_KEY", "dev-only-jwt-secret-key-change-me"
    )
    SQLALCHEMY_DATABASE_URI = _database_uri()
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    # JWT het han sau 1 ngay (co the doi bang env neu muon)
    JWT_ACCESS_TOKEN_EXPIRES = int(
        os.environ.get("JWT_ACCESS_TOKEN_EXPIRES_SECONDS", 86400)
    )
