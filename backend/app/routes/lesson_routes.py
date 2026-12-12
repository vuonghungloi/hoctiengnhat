"""Bai hoc: GET public, POST/PUT/DELETE chi admin."""
from flask import Blueprint, jsonify

from app.models import (
    Grammar, Kanji, LearningProgress, Lesson, ListeningExercise,
    StudyHistory, Vocabulary, db,
)
from app.utils.decorators import admin_required
from app.utils.helpers import (
    err, get_json, paginate, pagination_params, validate_level,
)

bp = Blueprint("lessons", __name__, url_prefix="/api/v1/lessons")


@bp.get("")
def list_lessons():
    page, per_page = pagination_params()
    query = Lesson.query.filter_by(is_active=True).order_by(
        Lesson.order_number, Lesson.id
    )
    items, meta = paginate(query, page, per_page)
    return jsonify({"data": [x.to_dict() for x in items], "meta": meta}), 200


@bp.get("/<int:lesson_id>")
def get_lesson(lesson_id):
    lesson = Lesson.query.get(lesson_id)
    if lesson is None:
        return err("Khong tim thay bai hoc", 404)
    return jsonify({"data": lesson.to_dict()}), 200


@bp.post("")
@admin_required
def create_lesson():
    data = get_json()
    title = (data.get("title") or "").strip()
    if not title:
        return err("title la bat buoc", 400)
    level_err = validate_level(data)
    if level_err:
        return err(level_err, 400)
    lesson = Lesson(
        title=title,
        description=data.get("description"),
        lesson_type=data.get("lesson_type"),
        level=(str(data.get("level") or "N5").strip().upper()),
        order_number=int(data.get("order_number") or 0),
        is_active=bool(data.get("is_active", True)),
    )
    db.session.add(lesson)
    db.session.commit()
    return jsonify({"data": lesson.to_dict()}), 201


@bp.put("/<int:lesson_id>")
@admin_required
def update_lesson(lesson_id):
    lesson = Lesson.query.get(lesson_id)
    if lesson is None:
        return err("Khong tim thay bai hoc", 404)
    data = get_json()
    level_err = validate_level(data)
    if level_err:
        return err(level_err, 400)
    if "title" in data:
        title = (data.get("title") or "").strip()
        if not title:
            return err("title khong duoc de trong", 400)
        lesson.title = title
    for field in ("description", "lesson_type", "level"):
        if field in data:
            value = data[field]
            if field == "level" and value is not None:
                value = str(value).strip().upper()
            setattr(lesson, field, value)
    if "order_number" in data:
        lesson.order_number = int(data["order_number"])
    if "is_active" in data:
        lesson.is_active = bool(data["is_active"])
    db.session.commit()
    return jsonify({"data": lesson.to_dict()}), 200


@bp.delete("/<int:lesson_id>")
@admin_required
def delete_lesson(lesson_id):
    lesson = Lesson.query.get(lesson_id)
    if lesson is None:
        return err("Khong tim thay bai hoc", 404)
    # QA-01 (quet cung lop): xoa bai hoc khong duoc 500 khi con dong
    # tham chieu. Quyet dinh: noi dung (tu vung/ngu phap/kanji/bai nghe)
    # va lich su hoc duoc giu lai, lesson_id -> NULL; tien do hoc
    # (learning_progress, lesson_id NOT NULL) thi xoa theo bai hoc vi
    # no chi co y nghia gan voi bai do. Tat ca trong 1 transaction.
    for model in (Vocabulary, Grammar, Kanji, ListeningExercise, StudyHistory):
        model.query.filter_by(lesson_id=lesson_id).update(
            {"lesson_id": None}, synchronize_session=False)
    LearningProgress.query.filter_by(lesson_id=lesson_id).delete(
        synchronize_session=False)
    db.session.delete(lesson)
    db.session.commit()
    return jsonify({"data": {"message": "Da xoa bai hoc"}}), 200
