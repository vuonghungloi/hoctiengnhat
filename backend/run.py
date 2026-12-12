"""Entry point: chay backend dev."""
import os

from app import create_app

app = create_app()

if __name__ == "__main__":
    # 0.0.0.0 de co the truy cap tu may khac trong LAN khi demo; mac dinh port 5000
    # debug CHI bat khi FLASK_DEBUG=1 (dev). Production chay bang gunicorn
    # (xem render.yaml) nen khong bao gio roi vao nhanh nay.
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("FLASK_PORT", 5000)),
        debug=os.environ.get("FLASK_DEBUG", "0") == "1",
    )
