"""Tien do hoc + tu yeu thich + lich su hoc.
Quy tac quyen so huu (giong exam history):
- Moi endpoint deu lay user_id tu JWT, KHONG bao gio tin user_id trong body
  hay query. User chi thay / sua du lieu cua chinh minh.
- Tien do: moi (user, lesson) chi co 1 dong -> POST la upsert, khong tao dong
  trung. Chi danh dau COMPLETED khi caller gui status="COMPLETED" mot cach
  ro rang; xem bai hay gui completion_percent=100 deu KHONG tu dong hoan thanh.
  Quy tac da chot: gui status=COMPLETED (kem percent < 100 hoac khong kem
  percent) thi percent bi ep ve 100, completed_at duoc dat.
- POST /progress/{lesson_id}/complete: cach danh dau hoan thanh ro rang nhat
  (percent=100, completed_at=now, ghi 1 dong study_history lesson_complete).
- POST /history: ghi 1 phien hoc thu cong (activity_type phai nam trong enum,
  duration_seconds >= 0). Mo chi tiet bai hoc (frontend) ghi 1 dong
  lesson_view qua endpoint nay + POST /progress IN_PROGRESS.
"""
from datetime import datetime, timezone

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from app.models import (
    ExamAttempt,
    FavoriteWord,
    LearningProgress,
    Lesson,
    StudyHistory,
    Vocabulary,
    db,
)
from app.utils.helpers import err, get_json, paginate, pagination_params

bp = Blueprint("progress", __name__, url_prefix="/api/v1")

ACTIVITY_TYPES = (
    "lesson_view", "lesson_study", "lesson_complete",
    "vocab_review", "vocabulary_review", "exam", "grammar", "kanji",
)


def _current_user_id():
    try:
        return int(get_jwt_identity())
    except (TypeError, ValueError):
        return None


# ------------------------------------------------------------------ tien do
@bp.get("/progress")
@jwt_required()
def get_progress_overview():
    uid = _current_user_id()
    lessons = Lesson.query.filter_by(is_active=True).order_by(Lesson.order_number, Lesson.id).all()
    progress_rows = LearningProgress.query.filter_by(user_id=uid).all()
    by_lesson = {p.lesson_id: p for p in progress_rows}

    completed = sum(1 for p in progress_rows if p.status == "COMPLETED")
    in_progress = sum(1 for p in progress_rows if p.status == "IN_PROGRESS")

    per_lesson = []
    for lesson in lessons:
        p = by_lesson.get(lesson.id)
        per_lesson.append({
            "lesson_id": lesson.id,
            "lesson_title": lesson.title,
            "lesson_type": lesson.lesson_type,
            "order_number": lesson.order_number,
            "completion_percent": float(p.completion_percent) if p else 0,
            "status": p.status if p else "NOT_STARTED",
            "completed_at": p.completed_at.isoformat() if p and p.completed_at else None,
        })

    # % hoan thanh tong the = trung binh % cac bai (0 khi chua hoc bai nao).
    overall_percent = (
        round(sum(p["completion_percent"] for p in per_lesson) / len(per_lesson), 2)
        if per_lesson else 0
    )

    favorites_count = FavoriteWord.query.filter_by(user_id=uid).count()
    total_words = Vocabulary.query.count()

    submitted = (
        ExamAttempt.query.filter_by(user_id=uid, status="submitted")
        .with_entities(ExamAttempt.score)
        .all()
    )
    scores = [float(s[0]) for s in submitted if s[0] is not None]
    exam_summary = {
        "attempts": len(scores),
        "best_score": max(scores) if scores else None,
        "avg_score": round(sum(scores) / len(scores), 2) if scores else None,
        "passed": sum(1 for s in scores if s >= 60),
    }

    recent_history = (
        StudyHistory.query.filter_by(user_id=uid)
        .order_by(StudyHistory.study_date.desc(), StudyHistory.id.desc())
        .limit(5)
        .all()
    )

    return jsonify({"data": {
        "lessons": {
            "total": len(lessons),
            "completed": completed,
            "in_progress": in_progress,
            "not_started": len(lessons) - completed - in_progress,
            "overall_percent": overall_percent,
            "per_lesson": per_lesson,
        },
        "words": {"total": total_words, "favorited": favorites_count},
        "exams": exam_summary,
        "recent_history": [h.to_dict() for h in recent_history],
    }}), 200


@bp.post("/progress")
@jwt_required()
def upsert_progress():
    uid = _current_user_id()
    data = get_json()
    lesson_id = data.get("lesson_id")
    if not lesson_id:
        return err("lesson_id la bat buoc", 400)
    lesson = Lesson.query.get(lesson_id)
    if lesson is None:
        return err("Khong tim thay bai hoc", 404)

    # completion_percent: 0-100, mac dinh giu nguyen (hoac 0 neu dong moi).
    percent = data.get("completion_percent")
    if percent is not None:
        try:
            percent = float(percent)
        except (TypeError, ValueError):
            return err("completion_percent khong hop le", 400)
        if percent < 0 or percent > 100:
            return err("completion_percent phai trong khoang 0-100", 400)

    # status: chi nhan gia tri hop le; KHONG tu dong COMPLETED khi percent=100.
    status = data.get("status")
    if status is not None and status not in ("NOT_STARTED", "IN_PROGRESS", "COMPLETED"):
        return err("status phai la NOT_STARTED / IN_PROGRESS / COMPLETED", 400)

    duration = data.get("duration_seconds")
    if duration is not None:
        try:
            duration = int(duration)
        except (TypeError, ValueError):
            return err("duration_seconds khong hop le", 400)
        if duration < 0:
            return err("duration_seconds phai >= 0", 400)

    progress = LearningProgress.query.filter_by(user_id=uid, lesson_id=lesson_id).first()
    is_new = progress is None
    if is_new:
        # Gan status mac dinh ngay tai day: default cua cot chi ap dung luc
        # INSERT nen progress.status con la None truoc khi flush.
        progress = LearningProgress(
            user_id=uid, lesson_id=lesson_id, status="NOT_STARTED", completion_percent=0
        )
        db.session.add(progress)

    was_completed = progress.status == "COMPLETED"
    if percent is not None:
        progress.completion_percent = percent
    if status is not None:
        progress.status = status
    elif percent is not None and percent > 0 and progress.status == "NOT_STARTED":
        progress.status = "IN_PROGRESS"
    # Quy tac da chot: COMPLETED luon di kem percent=100. Gui COMPLETED kem
    # percent < 100 (hoac khong gui percent) thi ep percent ve 100 thay vi 400.
    if progress.status == "COMPLETED":
        progress.completion_percent = 100
    if progress.status == "COMPLETED" and not was_completed:
        progress.completed_at = datetime.now(timezone.utc)
    elif progress.status != "COMPLETED":
        progress.completed_at = None

    # Lich su hoc: 1 dong / 1 lan POST co y nghia.
    # Hoan thanh bai -> "lesson_complete"; con lai neu co thoi gian hoc -> "lesson_study".
    just_completed = progress.status == "COMPLETED" and not was_completed
    if just_completed:
        db.session.add(StudyHistory(
            user_id=uid, lesson_id=lesson_id,
            duration_seconds=duration or 0, activity_type="lesson_complete",
        ))
    elif duration:
        db.session.add(StudyHistory(
            user_id=uid, lesson_id=lesson_id,
            duration_seconds=duration, activity_type="lesson_study",
        ))

    db.session.commit()
    db.session.refresh(progress)
    return jsonify({"data": progress.to_dict()}), 201 if is_new else 200


@bp.post("/progress/<int:lesson_id>/complete")
@jwt_required()
def complete_lesson(lesson_id):
    """Danh dau hoan thanh bai hoc (cach ro rang nhat, thay cho gui
    status=COMPLETED qua POST /progress). Dat percent=100, completed_at=now
    va ghi 1 dong study_history activity_type=lesson_complete."""
    uid = _current_user_id()
    lesson = Lesson.query.get(lesson_id)
    if lesson is None:
        return err("Khong tim thay bai hoc", 404)

    duration = get_json().get("duration_seconds")
    if duration is not None:
        try:
            duration = int(duration)
        except (TypeError, ValueError):
            return err("duration_seconds khong hop le", 400)
        if duration < 0:
            return err("duration_seconds phai >= 0", 400)

    progress = LearningProgress.query.filter_by(user_id=uid, lesson_id=lesson_id).first()
    is_new = progress is None
    if is_new:
        progress = LearningProgress(
            user_id=uid, lesson_id=lesson_id, status="NOT_STARTED", completion_percent=0
        )
        db.session.add(progress)

    was_completed = progress.status == "COMPLETED"
    progress.status = "COMPLETED"
    progress.completion_percent = 100
    if not was_completed:
        progress.completed_at = datetime.now(timezone.utc)
        db.session.add(StudyHistory(
            user_id=uid, lesson_id=lesson_id,
            duration_seconds=duration or 0, activity_type="lesson_complete",
        ))
    db.session.commit()
    db.session.refresh(progress)
    return jsonify({"data": progress.to_dict()}), 201 if is_new else 200


# ------------------------------------------------------------------ tu yeu thich
@bp.get("/favorites")
@jwt_required()
def list_favorites():
    uid = _current_user_id()
    page, per_page = pagination_params()
    query = (
        FavoriteWord.query.filter_by(user_id=uid)
        .order_by(FavoriteWord.created_at.desc(), FavoriteWord.id.desc())
    )
    items, meta = paginate(query, page, per_page)
    return jsonify({"data": [x.to_dict() for x in items], "meta": meta}), 200


@bp.post("/favorites")
@jwt_required()
def add_favorite():
    uid = _current_user_id()
    data = get_json()
    vocabulary_id = data.get("vocabulary_id")
    if not vocabulary_id:
        return err("vocabulary_id la bat buoc", 400)
    word = Vocabulary.query.get(vocabulary_id)
    if word is None:
        return err("Khong tim thay tu vung", 404)
    existing = FavoriteWord.query.filter_by(user_id=uid, vocabulary_id=vocabulary_id).first()
    if existing is not None:
        return err("Tu nay da co trong danh sach yeu thich", 409)
    fav = FavoriteWord(user_id=uid, vocabulary_id=vocabulary_id)
    db.session.add(fav)
    db.session.commit()
    return jsonify({"data": fav.to_dict()}), 201


@bp.delete("/favorites/<int:vocabulary_id>")
@jwt_required()
def remove_favorite(vocabulary_id):
    uid = _current_user_id()
    fav = FavoriteWord.query.filter_by(user_id=uid, vocabulary_id=vocabulary_id).first()
    if fav is None:
        return err("Tu nay khong co trong danh sach yeu thich", 404)
    db.session.delete(fav)
    db.session.commit()
    return jsonify({"data": {"message": "Da bo khoi danh sach yeu thich"}}), 200


@bp.get("/favorites/<int:vocabulary_id>/status")
@jwt_required()
def favorite_status(vocabulary_id):
    """Kiem tra 1 tu co dang duoc yeu thich khong (UI dung de hien tim day).
    Tu khong ton tai -> 404; tu chua luu -> is_favorite=false."""
    uid = _current_user_id()
    if Vocabulary.query.get(vocabulary_id) is None:
        return err("Khong tim thay tu vung", 404)
    is_fav = (
        FavoriteWord.query.filter_by(user_id=uid, vocabulary_id=vocabulary_id).first()
        is not None
    )
    return jsonify({"data": {"vocabulary_id": vocabulary_id, "is_favorite": is_fav}}), 200


# ------------------------------------------------------------------ lich su hoc
@bp.get("/history")
@jwt_required()
def list_history():
    uid = _current_user_id()
    page, per_page = pagination_params()
    query = StudyHistory.query.filter_by(user_id=uid)
    activity_type = request.args.get("activity_type", "").strip()
    if activity_type:
        if activity_type not in ACTIVITY_TYPES:
            return err("activity_type khong hop le", 400)
        query = query.filter_by(activity_type=activity_type)
    query = query.order_by(StudyHistory.study_date.desc(), StudyHistory.id.desc())
    items, meta = paginate(query, page, per_page)
    return jsonify({"data": [x.to_dict() for x in items], "meta": meta}), 200


@bp.post("/history")
@jwt_required()
def create_history():
    """Ghi 1 phien hoc thu cong. lesson_id tuy chon (null neu khong gan bai
    cu the, vd on tu yeu thich); duration_seconds >= 0; activity_type phai
    nam trong enum. Luon lay user_id tu JWT."""
    uid = _current_user_id()
    data = get_json()
    activity_type = data.get("activity_type")
    if not activity_type:
        return err("activity_type la bat buoc", 400)
    if activity_type not in ACTIVITY_TYPES:
        return err(
            "activity_type phai la " + " / ".join(ACTIVITY_TYPES), 400
        )
    lesson_id = data.get("lesson_id")
    if lesson_id is not None and Lesson.query.get(lesson_id) is None:
        return err("Khong tim thay bai hoc", 404)
    duration = data.get("duration_seconds", 0)
    try:
        duration = int(duration)
    except (TypeError, ValueError):
        return err("duration_seconds khong hop le", 400)
    if duration < 0:
        return err("duration_seconds phai >= 0", 400)
    row = StudyHistory(
        user_id=uid, lesson_id=lesson_id,
        duration_seconds=duration, activity_type=activity_type,
    )
    db.session.add(row)
    db.session.commit()
    return jsonify({"data": row.to_dict()}), 201
