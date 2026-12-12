"""Tu vung: GET public (tim kiem/loc/phan trang), POST/PUT/DELETE chi admin."""
from flask import Blueprint, jsonify, request
from sqlalchemy import or_

from app.models import FavoriteWord, Lesson, Vocabulary, db
from app.utils.decorators import admin_required
from app.utils.helpers import err, get_json, level_param, paginate, pagination_params, validate_level

bp = Blueprint("vocabulary", __name__, url_prefix="/api/v1/vocabulary")


@bp.get("")
def list_vocabulary():
    page, per_page = pagination_params()
    query = Vocabulary.query
    q = request.args.get("q", "").strip()
    if q:
        like = f"%{q}%"
        query = query.filter(
            or_(
                Vocabulary.japanese.like(like),
                Vocabulary.hiragana.like(like),
                Vocabulary.romaji.like(like),
                Vocabulary.meaning_vi.like(like),
                Vocabulary.example_jp.like(like),
                Vocabulary.example_romaji.like(like),
                Vocabulary.example_vi.like(like),
            )
        )
    lesson_id = request.args.get("lesson_id", "").strip()
    if lesson_id:
        try:
            query = query.filter_by(lesson_id=int(lesson_id))
        except ValueError:
            return err("lesson_id khong hop le", 400)
    word_type = request.args.get("word_type", "").strip()
    if word_type:
        query = query.filter_by(word_type=word_type)
    level, level_err = level_param()
    if level_err:
        return err(level_err, 400)
    if level:
        query = query.filter_by(level=level)
    query = query.order_by(Vocabulary.id)
    items, meta = paginate(query, page, per_page)
    return jsonify({"data": [x.to_dict() for x in items], "meta": meta}), 200


@bp.get("/<int:vocab_id>")
def get_vocabulary(vocab_id):
    item = Vocabulary.query.get(vocab_id)
    if item is None:
        return err("Khong tim thay tu vung", 404)
    return jsonify({"data": item.to_dict()}), 200


def _validate_vocab(data, partial=False):
    """Kiem tra du lieu tu vung. partial=True khi PUT (chi kiem tra field co gui)."""
    required = ("japanese", "hiragana", "romaji", "meaning_vi")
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
def create_vocabulary():
    data = get_json()
    msg = _validate_vocab(data)
    if msg:
        return err(msg, 400)
    item = Vocabulary(
        lesson_id=data.get("lesson_id"),
        level=(str(data.get("level") or "N5").strip().upper()),
        japanese=data["japanese"].strip(),
        hiragana=data["hiragana"].strip(),
        romaji=data["romaji"].strip(),
        meaning_vi=data["meaning_vi"].strip(),
        word_type=data.get("word_type"),
        example_jp=data.get("example_jp"),
        example_romaji=data.get("example_romaji"),
        example_vi=data.get("example_vi"),
        audio_url=data.get("audio_url"),
    )
    db.session.add(item)
    db.session.commit()
    return jsonify({"data": item.to_dict()}), 201


@bp.put("/<int:vocab_id>")
@admin_required
def update_vocabulary(vocab_id):
    item = Vocabulary.query.get(vocab_id)
    if item is None:
        return err("Khong tim thay tu vung", 404)
    data = get_json()
    msg = _validate_vocab(data, partial=True)
    if msg:
        return err(msg, 400)
    for field in (
        "lesson_id", "level", "japanese", "hiragana", "romaji", "meaning_vi", "word_type",
        "example_jp", "example_romaji", "example_vi", "audio_url",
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


@bp.delete("/<int:vocab_id>")
@admin_required
def delete_vocabulary(vocab_id):
    item = Vocabulary.query.get(vocab_id)
    if item is None:
        return err("Khong tim thay tu vung", 404)
    # QA-01: tu da duoc yeu thich thi xoa cac dong favorite_words tham
    # chieu trong cung transaction (truoc day ORM co gang set
    # vocabulary_id=NULL tren cot NOT NULL -> 500).
    FavoriteWord.query.filter_by(vocabulary_id=vocab_id).delete(
        synchronize_session=False)
    db.session.delete(item)
    db.session.commit()
    return jsonify({"data": {"message": "Da xoa tu vung"}}), 200
