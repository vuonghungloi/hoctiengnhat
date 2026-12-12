"""WSGI entry point cho production (Render / gunicorn).

Chay: gunicorn --bind 0.0.0.0:$PORT wsgi:app
Khong dung run.py o production vi no la dev server + debug.
"""
from run import app

__all__ = ["app"]
