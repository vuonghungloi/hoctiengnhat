"""Helper dung chung cho cac route: phan trang + doc JSON an toan."""
from flask import jsonify, request


def pagination_params(default_per_page=20, max_per_page=300):
    """Doc ?page=&per_page=, mac dinh page=1, per_page=20, toi da 300."""
    try:
        page = int(request.args.get("page", 1))
    except ValueError:
        page = 1
    try:
        per_page = int(request.args.get("per_page", default_per_page))
    except ValueError:
        per_page = default_per_page
    page = max(page, 1)
    per_page = min(max(per_page, 1), max_per_page)
    return page, per_page


def paginate(query, page, per_page):
    """Tra ve (items, meta) theo dinh dang thong nhat."""
    result = query.paginate(page=page, per_page=per_page, error_out=False)
    return result.items, {
        "page": result.page,
        "per_page": result.per_page,
        "total": result.total,
        "pages": result.pages,
    }


def get_json():
    """Lay body JSON, tra {} neu khong co / sai dinh dang (de route tu validate)."""
    return request.get_json(silent=True) or {}


def err(message, status=400):
    return jsonify({"error": message}), status


JLPT_LEVELS = ("N5", "N4", "N3", "N2", "N1")


def level_param():
    """Doc ?level=N5..N1. Tra (level|None, loi|None); khong gui -> (None, None)."""
    raw = request.args.get("level", "").strip().upper()
    if not raw:
        return None, None
    if raw not in JLPT_LEVELS:
        return None, "level chi nhan N5, N4, N3, N2 hoac N1"
    return raw, None


def validate_level(data):
    """Kiem tra field level trong body admin (neu co gui). Tra loi hoac None."""
    if "level" in data and data.get("level") is not None:
        if str(data["level"]).strip().upper() not in JLPT_LEVELS:
            return "level chi nhan N5, N4, N3, N2 hoac N1"
    return None


def parse_options_payload(data):
    """Doc field options trong body tao/sua cau hoi (exam + listening).

    Tra (options, loi): options la None neu body khong gui options
    (luong cu: tao cau hoi roi them phuong an tung cai qua endpoint
    options rieng). Neu co gui thi phai la danh sach khong rong, moi
    phuong an co option_text, va DUNG 1 phuong an is_correct=true —
    0 hoac tu 2 dap an dung tro len deu bi tu choi (400).
    """
    if "options" not in data or data.get("options") is None:
        return None, None
    raw = data["options"]
    if not isinstance(raw, list) or not raw:
        return None, "options phai la danh sach phuong an khong rong"
    options = []
    for opt in raw:
        if not isinstance(opt, dict):
            return None, "Moi phuong an phai la object {option_text, is_correct}"
        text = (opt.get("option_text") or "").strip() if isinstance(
            opt.get("option_text"), str) else ""
        if not text:
            return None, "option_text khong duoc de trong"
        options.append((text, bool(opt.get("is_correct", False))))
    if sum(1 for _t, ok in options if ok) != 1:
        return None, "Moi cau hoi phai co dung 1 dap an dung (is_correct=true)"
    return options, None
