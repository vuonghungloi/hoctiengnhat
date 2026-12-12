"""Bang chu cai: GET public (loc theo type/group), POST/PUT/DELETE chi admin."""
from flask import Blueprint, jsonify, request
from sqlalchemy import or_

from app.models import Alphabet, db
from app.utils.decorators import admin_required
from app.utils.helpers import err, get_json, paginate, pagination_params

bp = Blueprint("alphabets", __name__, url_prefix="/api/v1/alphabets")


@bp.get("")
def list_alphabets():
    page, per_page = pagination_params(default_per_page=250, max_per_page=300)
    query = Alphabet.query
    alphabet_type = request.args.get("type", "").strip().upper()
    if alphabet_type:
        if alphabet_type not in ("HIRAGANA", "KATAKANA"):
            return err("type chi nhan HIRAGANA hoac KATAKANA", 400)
        query = query.filter_by(alphabet_type=alphabet_type)
    group = request.args.get("group", "").strip()
    if group:
        query = query.filter_by(group_name=group)
    # Tim kiem theo ky tu hoac romaji (?search=ka / ?q=か; q la alias
    # cho nhat quan voi cac endpoint khac).
    search = (request.args.get("search", "") or request.args.get("q", "")).strip()
    if search:
        like = f"%{search}%"
        query = query.filter(or_(Alphabet.character.like(like),
                                 Alphabet.romaji.like(like)))
    query = query.order_by(Alphabet.id)
    items, meta = paginate(query, page, per_page)
    return jsonify({"data": [x.to_dict() for x in items], "meta": meta}), 200


@bp.get("/<int:alphabet_id>")
def get_alphabet(alphabet_id):
    item = Alphabet.query.get(alphabet_id)
    if item is None:
        return err("Khong tim thay ky tu", 404)
    return jsonify({"data": item.to_dict()}), 200


def _duplicate(character, alphabet_type, exclude_id=None):
    """Trung ky tu = cung alphabet_type + character (vd あ HIRAGANA)."""
    query = Alphabet.query.filter_by(character=character,
                                     alphabet_type=alphabet_type)
    if exclude_id is not None:
        query = query.filter(Alphabet.id != exclude_id)
    return query.first() is not None


@bp.post("")
@admin_required
def create_alphabet():
    data = get_json()
    character = (data.get("character") or "").strip()
    romaji = (data.get("romaji") or "").strip()
    alphabet_type = (data.get("alphabet_type") or "").strip().upper()
    if not character or not romaji:
        return err("character va romaji la bat buoc", 400)
    if alphabet_type not in ("HIRAGANA", "KATAKANA"):
        return err("alphabet_type chi nhan HIRAGANA hoac KATAKANA", 400)
    if _duplicate(character, alphabet_type):
        return err("Ky tu nay da ton tai trong bang chu cai nay", 400)
    item = Alphabet(
        character=character,
        romaji=romaji,
        meaning_vi=data.get("meaning_vi"),
        alphabet_type=alphabet_type,
        group_name=data.get("group_name"),
        audio_url=data.get("audio_url"),
    )
    db.session.add(item)
    db.session.commit()
    return jsonify({"data": item.to_dict()}), 201


@bp.put("/<int:alphabet_id>")
@admin_required
def update_alphabet(alphabet_id):
    item = Alphabet.query.get(alphabet_id)
    if item is None:
        return err("Khong tim thay ky tu", 404)
    data = get_json()
    new_character = item.character
    new_type = item.alphabet_type
    if "character" in data:
        new_character = (data.get("character") or "").strip()
        if not new_character:
            return err("character khong duoc de trong", 400)
    if "romaji" in data and not (data.get("romaji") or "").strip():
        return err("romaji khong duoc de trong", 400)
    if "alphabet_type" in data:
        new_type = (data.get("alphabet_type") or "").strip().upper()
        if new_type not in ("HIRAGANA", "KATAKANA"):
            return err("alphabet_type chi nhan HIRAGANA hoac KATAKANA", 400)
    if _duplicate(new_character, new_type, exclude_id=item.id):
        return err("Ky tu nay da ton tai trong bang chu cai nay", 400)
    for field in ("character", "romaji", "meaning_vi", "group_name", "audio_url"):
        if field in data:
            value = data[field]
            setattr(item, field, value.strip() if isinstance(value, str) else value)
    item.alphabet_type = new_type
    db.session.commit()
    return jsonify({"data": item.to_dict()}), 200


@bp.delete("/<int:alphabet_id>")
@admin_required
def delete_alphabet(alphabet_id):
    item = Alphabet.query.get(alphabet_id)
    if item is None:
        return err("Khong tim thay ky tu", 404)
    db.session.delete(item)
    db.session.commit()
    return jsonify({"data": {"message": "Da xoa ky tu"}}), 200
