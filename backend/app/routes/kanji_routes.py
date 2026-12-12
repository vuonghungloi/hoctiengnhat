"""Kanji: GET public (tim kiem/loc/phan trang), POST/PUT/DELETE chi admin."""
from flask import Blueprint, jsonify, request
from sqlalchemy import or_

from app.models import Kanji, Lesson, db
from app.utils.decorators import admin_required
from app.utils.helpers import err, get_json, level_param, paginate, pagination_params, validate_level

bp = Blueprint("kanji", __name__, url_prefix="/api/v1/kanji")


def _int_param(name):
    """Doc 1 query param so nguyen, tra (gia tri, loi)."""
    raw = request.args.get(name, "").strip()
    if not raw:
        return None, None
    try:
        return int(raw), None
    except ValueError:
        return None, f"{name} khong hop le"


@bp.get("")
def list_kanji():
    page, per_page = pagination_params()
    query = Kanji.query
    q = request.args.get("q", "").strip()
    if q:
        like = f"%{q}%"
        query = query.filter(
            or_(
                Kanji.character.like(like),
                Kanji.meaning_vi.like(like),
                Kanji.onyomi.like(like),
                Kanji.kunyomi.like(like),
                Kanji.onyomi_romaji.like(like),
                Kanji.kunyomi_romaji.like(like),
                Kanji.example.like(like),
                Kanji.example_romaji.like(like),
            )
        )
    lesson_id = request.args.get("lesson_id", "").strip()
    if lesson_id:
        try:
            query = query.filter_by(lesson_id=int(lesson_id))
        except ValueError:
            return err("lesson_id khong hop le", 400)
    stroke_count, msg = _int_param("stroke_count")
    if msg:
        return err(msg, 400)
    if stroke_count is not None:
        query = query.filter_by(stroke_count=stroke_count)
    min_strokes, msg = _int_param("min_strokes")
    if msg:
        return err(msg, 400)
    if min_strokes is not None:
        query = query.filter(Kanji.stroke_count >= min_strokes)
    max_strokes, msg = _int_param("max_strokes")
    if msg:
        return err(msg, 400)
    if max_strokes is not None:
        query = query.filter(Kanji.stroke_count <= max_strokes)
    level, level_err = level_param()
    if level_err:
        return err(level_err, 400)
    if level:
        query = query.filter_by(level=level)
    query = query.order_by(Kanji.stroke_count, Kanji.id)
    items, meta = paginate(query, page, per_page)
    return jsonify({"data": [x.to_dict() for x in items], "meta": meta}), 200


@bp.get("/<int:kanji_id>")
def get_kanji(kanji_id):
    item = Kanji.query.get(kanji_id)
    if item is None:
        return err("Khong tim thay Kanji", 404)
    return jsonify({"data": item.to_dict()}), 200


def _validate_kanji(data, partial=False):
    """Kiem tra du lieu Kanji. partial=True khi PUT (chi kiem tra field co gui)."""
    required = ("character", "meaning_vi", "stroke_count")
    for field in required:
        if field in data:
            value = data.get(field)
            if isinstance(value, str) and not value.strip():
                return f"{field} khong duoc de trong"
            if field == "stroke_count":
                # bool la subclass cua int trong Python: true khong
                # duoc tinh la 1 net.
                if isinstance(value, bool) or not isinstance(value, int) or value < 1:
                    return "stroke_count phai la so nguyen >= 1"
        elif not partial:
            return f"{field} la bat buoc"
    level_err = validate_level(data)
    if level_err:
        return level_err
    if "lesson_id" in data and data.get("lesson_id") is not None:
        if Lesson.query.get(data["lesson_id"]) is None:
            return "lesson_id khong ton tai"
    return None


@bp.post("")
@admin_required
def create_kanji():
    data = get_json()
    msg = _validate_kanji(data)
    if msg:
        return err(msg, 400)
    item = Kanji(
        lesson_id=data.get("lesson_id"),
        level=(str(data.get("level") or "N5").strip().upper()),
        character=data["character"].strip(),
        meaning_vi=data["meaning_vi"].strip(),
        onyomi=(data.get("onyomi") or "").strip() or None,
        kunyomi=(data.get("kunyomi") or "").strip() or None,
        onyomi_romaji=(data.get("onyomi_romaji") or "").strip() or None,
        kunyomi_romaji=(data.get("kunyomi_romaji") or "").strip() or None,
        stroke_count=data["stroke_count"],
        example=data.get("example"),
        example_romaji=(data.get("example_romaji") or "").strip() or None,
        audio_url=data.get("audio_url"),
    )
    db.session.add(item)
    db.session.commit()
    return jsonify({"data": item.to_dict()}), 201


@bp.put("/<int:kanji_id>")
@admin_required
def update_kanji(kanji_id):
    item = Kanji.query.get(kanji_id)
    if item is None:
        return err("Khong tim thay Kanji", 404)
    data = get_json()
    msg = _validate_kanji(data, partial=True)
    if msg:
        return err(msg, 400)
    for field in (
        "lesson_id", "level", "character", "meaning_vi", "onyomi", "kunyomi",
        "onyomi_romaji", "kunyomi_romaji",
        "stroke_count", "example", "example_romaji", "audio_url",
    ):
        if field in data:
            value = data[field]
            if isinstance(value, str):
                value = value.strip()
                if field == "level":
                    value = value.upper()
            setattr(item, field, value)
    db.session.commit()
    return jsonify({"data": item.to_dict()}), 200


@bp.delete("/<int:kanji_id>")
@admin_required
def delete_kanji(kanji_id):
    item = Kanji.query.get(kanji_id)
    if item is None:
        return err("Khong tim thay Kanji", 404)
    db.session.delete(item)
    db.session.commit()
    return jsonify({"data": {"message": "Da xoa Kanji"}}), 200
