"""Ngu phap: GET public (tim kiem/loc/phan trang), POST/PUT/DELETE chi admin."""
from flask import Blueprint, jsonify, request
from sqlalchemy import or_

from app.models import Grammar, Lesson, db
from app.utils.decorators import admin_required
from app.utils.helpers import err, get_json, level_param, paginate, pagination_params, validate_level

bp = Blueprint("grammar", __name__, url_prefix="/api/v1/grammar")


@bp.get("")
def list_grammar():
    page, per_page = pagination_params()
    query = Grammar.query
    q = request.args.get("q", "").strip()
    if q:
        like = f"%{q}%"
        query = query.filter(
            or_(
                Grammar.grammar_pattern.like(like),
                Grammar.romaji.like(like),
                Grammar.meaning_vi.like(like),
                Grammar.explanation.like(like),
                Grammar.example_jp.like(like),
                Grammar.example_romaji.like(like),
                Grammar.example_vi.like(like),
            )
        )
    lesson_id = request.args.get("lesson_id", "").strip()
    if lesson_id:
        try:
            query = query.filter_by(lesson_id=int(lesson_id))
        except ValueError:
            return err("lesson_id khong hop le", 400)
    level, level_err = level_param()
    if level_err:
        return err(level_err, 400)
    if level:
        query = query.filter_by(level=level)
    query = query.order_by(Grammar.id)
    items, meta = paginate(query, page, per_page)
    return jsonify({"data": [x.to_dict() for x in items], "meta": meta}), 200


@bp.get("/<int:grammar_id>")
def get_grammar(grammar_id):
    item = Grammar.query.get(grammar_id)
    if item is None:
        return err("Khong tim thay mau ngu phap", 404)
    return jsonify({"data": item.to_dict()}), 200


def _validate_grammar(data, partial=False):
    """Kiem tra du lieu ngu phap. partial=True khi PUT (chi kiem tra field co gui)."""
    required = ("grammar_pattern", "meaning_vi")
    for field in required:
        if field in data:
            if not (data.get(field) or "").strip():
                return f"{field} khong duoc de trong"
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
def create_grammar():
    data = get_json()
    msg = _validate_grammar(data)
    if msg:
        return err(msg, 400)
    item = Grammar(
        lesson_id=data.get("lesson_id"),
        level=(str(data.get("level") or "N5").strip().upper()),
        grammar_pattern=data["grammar_pattern"].strip(),
        romaji=(data.get("romaji") or "").strip() or None,
        meaning_vi=data["meaning_vi"].strip(),
        explanation=data.get("explanation"),
        example_jp=data.get("example_jp"),
        example_romaji=data.get("example_romaji"),
        example_vi=data.get("example_vi"),
    )
    db.session.add(item)
    db.session.commit()
    return jsonify({"data": item.to_dict()}), 201


@bp.put("/<int:grammar_id>")
@admin_required
def update_grammar(grammar_id):
    item = Grammar.query.get(grammar_id)
    if item is None:
        return err("Khong tim thay mau ngu phap", 404)
    data = get_json()
    msg = _validate_grammar(data, partial=True)
    if msg:
        return err(msg, 400)
    for field in (
        "lesson_id", "level", "grammar_pattern", "romaji", "meaning_vi", "explanation",
        "example_jp", "example_romaji", "example_vi",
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


@bp.delete("/<int:grammar_id>")
@admin_required
def delete_grammar(grammar_id):
    item = Grammar.query.get(grammar_id)
    if item is None:
        return err("Khong tim thay mau ngu phap", 404)
    db.session.delete(item)
    db.session.commit()
    return jsonify({"data": {"message": "Da xoa mau ngu phap"}}), 200
