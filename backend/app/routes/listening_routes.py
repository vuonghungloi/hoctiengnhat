"""Luyen nghe N5.
Quy tac an toan quan trong (giong de thi):
- GET /listening/{id} (khi nghe) KHONG BAO GIO tra is_correct, explanation
  hay transcript_jp / transcript_romaji / translation_vi. Transcript chi
  duoc tra SAU KHI nop bai (trong response submit), neu lo truoc thi
  bai nghe mat y nghia.
- Am thanh: khong co file mp3. Frontend doc audio_text bang Web Speech
  API (speechSynthesis, ja-JP, toc do cham ~0.7). audio_url de NULL de
  sau nay upload mp3 neu co.
- Diem = so cau dung / tong so cau * 100, cham o backend khi nop bai.
- Xoa bai nghe: chan neu bai da co luot luyen nghe, tranh mat lich su.
"""
from datetime import datetime, timezone

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from app.models import (
    ListeningAnswer, ListeningAttempt, ListeningExercise, ListeningOption,
    ListeningQuestion, db,
)
from app.utils.decorators import admin_required
from app.utils.helpers import (
    err, get_json, paginate, pagination_params, parse_options_payload,
    validate_level,
)

bp = Blueprint("listening", __name__, url_prefix="/api/v1/listening")


def _sync_total(exercise):
    exercise.total_questions = ListeningQuestion.query.filter_by(
        exercise_id=exercise.id
    ).count()


def _current_user_id():
    try:
        return int(get_jwt_identity())
    except (TypeError, ValueError):
        return None


def _attempt_results(attempt):
    answers = (
        ListeningAnswer.query.filter_by(attempt_id=attempt.id)
        .order_by(ListeningAnswer.id)
        .all()
    )
    return [a.to_dict(include_correct=True) for a in answers]


# ------------------------------------------------------------------ public
@bp.get("")
def list_exercises():
    page, per_page = pagination_params()
    query = ListeningExercise.query.order_by(
        ListeningExercise.order_number, ListeningExercise.id
    )
    difficulty = None
    try:
        difficulty = int(request.args.get("difficulty", ""))
    except (TypeError, ValueError):
        difficulty = None
    if difficulty is not None:
        query = query.filter_by(difficulty=difficulty)
    lesson_id = request.args.get("lesson_id")
    if lesson_id:
        try:
            query = query.filter_by(lesson_id=int(lesson_id))
        except ValueError:
            return err("lesson_id khong hop le", 400)
    items, meta = paginate(query, page, per_page)
    return jsonify({"data": [x.to_dict() for x in items], "meta": meta}), 200


# ------------------------------------------------------------------ lam bai
@bp.get("/history")
@jwt_required()
def list_history():
    uid = _current_user_id()
    page, per_page = pagination_params()
    query = (
        ListeningAttempt.query.filter_by(user_id=uid)
        .order_by(ListeningAttempt.submitted_at.desc(), ListeningAttempt.id.desc())
    )
    items, meta = paginate(query, page, per_page)
    return jsonify({"data": [x.to_dict() for x in items], "meta": meta}), 200


@bp.get("/history/<int:attempt_id>")
@jwt_required()
def get_history_attempt(attempt_id):
    uid = _current_user_id()
    attempt = ListeningAttempt.query.get(attempt_id)
    if attempt is None:
        return err("Khong tim thay luot luyen nghe", 404)
    if attempt.user_id != uid:
        return err("Khong co quyen xem luot luyen nghe cua nguoi khac", 403)
    data = attempt.to_dict()
    data["results"] = _attempt_results(attempt)
    exercise = attempt.exercise
    if exercise is not None:
        data["transcript_jp"] = exercise.transcript_jp
        data["transcript_romaji"] = exercise.transcript_romaji
        data["translation_vi"] = exercise.translation_vi
        data["audio_text"] = exercise.audio_text
    return jsonify({"data": data}), 200


@bp.get("/<int:exercise_id>")
@jwt_required()
def get_exercise_for_practice(exercise_id):
    exercise = ListeningExercise.query.get(exercise_id)
    if exercise is None:
        return err("Khong tim thay bai luyen nghe", 404)
    if not exercise.is_active:
        return err("Bai luyen nghe nay dang tam dung", 400)
    # KHONG truyen include_correct / include_transcript: chi cau hoi +
    # phuong an (khong dap an dung), khong transcript. audio_text CO
    # tra o day (da dang nhap, frontend can doc thanh tieng bang Web
    # Speech API) nhung danh sach public thi khong (QA-02).
    # shuffle_options: xao tron thu tu phuong an moi lan tai bai nghe,
    # dap an dung khong con luon o vi tri dau tien.
    return jsonify({"data": exercise.to_dict(include_questions=True,
                                              shuffle_options=True,
                                              include_audio_text=True)}), 200


@bp.get("/admin/<int:exercise_id>")
@admin_required
def get_exercise_admin(exercise_id):
    """Admin xem day du 1 bai nghe (kem audio_text + transcript) de sua.
    Can endpoint rieng vi danh sach public khong con tra audio_text
    va chi tiet hoc vien khong tra transcript (QA-02)."""
    exercise = ListeningExercise.query.get(exercise_id)
    if exercise is None:
        return err("Khong tim thay bai luyen nghe", 404)
    return jsonify({"data": exercise.to_dict(
        include_questions=True, include_correct=True,
        include_transcript=True, include_audio_text=True)}), 200


@bp.post("/<int:exercise_id>/submit")
@jwt_required()
def submit_exercise(exercise_id):
    uid = _current_user_id()
    exercise = ListeningExercise.query.get(exercise_id)
    if exercise is None:
        return err("Khong tim thay bai luyen nghe", 404)
    if not exercise.is_active:
        return err("Bai luyen nghe nay dang tam dung", 400)
    data = get_json()
    answers = data.get("answers") or []
    if not isinstance(answers, list):
        return err("answers phai la danh sach", 400)
    questions = sorted(exercise.questions, key=lambda q: q.id)
    if not questions:
        return err("Bai luyen nghe chua co cau hoi", 400)
    q_by_id = {q.id: q for q in questions}
    seen = set()
    submitted = {}
    for ans in answers:
        if not isinstance(ans, dict):
            return err("Moi cau tra loi phai la object", 400)
        qid = ans.get("question_id")
        if qid in seen:
            return err("Cau tra loi bi trung lap", 400)
        seen.add(qid)
        if qid not in q_by_id:
            return err(f"Cau hoi {qid} khong thuoc bai nghe nay", 400)
        opt_id = ans.get("selected_option_id")
        if opt_id is not None:
            opt = ListeningOption.query.get(opt_id)
            if opt is None or opt.question_id != qid:
                return err(f"Dap an {opt_id} khong thuoc cau hoi {qid}", 400)
        submitted[qid] = opt_id

    # Cham diem o backend: so cau dung / tong so cau * 100.
    attempt = ListeningAttempt(
        user_id=uid, exercise_id=exercise_id,
        submitted_at=datetime.now(timezone.utc),
    )
    db.session.add(attempt)
    db.session.flush()
    correct = 0
    for q in questions:
        opt_id = submitted.get(q.id)
        correct_opt = next((o for o in q.options if o.is_correct), None)
        is_ok = bool(opt_id is not None and correct_opt is not None and opt_id == correct_opt.id)
        if is_ok:
            correct += 1
        db.session.add(ListeningAnswer(
            attempt_id=attempt.id, question_id=q.id,
            selected_option_id=opt_id, is_correct=is_ok,
        ))
    total = len(questions)
    score = round(correct / total * 100, 2) if total else 0.0
    attempt.score = score
    db.session.commit()
    db.session.refresh(attempt)
    # Transcript CHI duoc tra o day (sau khi nop bai).
    return jsonify({
        "data": {
            "attempt_id": attempt.id,
            "exercise_id": exercise.id,
            "exercise_title": exercise.title,
            "score": score,
            "total": total,
            "correct": correct,
            "submitted_at": attempt.submitted_at.isoformat(),
            "results": _attempt_results(attempt),
            "audio_text": exercise.audio_text,
            "transcript_jp": exercise.transcript_jp,
            "transcript_romaji": exercise.transcript_romaji,
            "translation_vi": exercise.translation_vi,
        }
    }), 200


# ------------------------------------------------------------------ admin: bai nghe
def _validate_exercise(data, partial=False):
    for field in ("title", "audio_text", "transcript_jp"):
        if field in data:
            if not (data.get(field) or "").strip():
                return f"{field} khong duoc de trong"
        elif not partial:
            return f"{field} la bat buoc"
    level_err = validate_level(data)
    if level_err:
        return level_err
    if "difficulty" in data and data.get("difficulty") is not None:
        try:
            if int(data["difficulty"]) not in (1, 2, 3):
                return "difficulty phai la 1, 2 hoac 3"
        except (TypeError, ValueError):
            return "difficulty khong hop le"
    return None


@bp.post("")
@admin_required
def create_exercise():
    data = get_json()
    msg = _validate_exercise(data)
    if msg:
        return err(msg, 400)
    exercise = ListeningExercise(
        lesson_id=data.get("lesson_id"),
        title=data["title"].strip(),
        description=data.get("description"),
        level=(str(data.get("level") or "N5").strip().upper()),
        audio_text=data["audio_text"].strip(),
        transcript_jp=data["transcript_jp"].strip(),
        transcript_romaji=data.get("transcript_romaji"),
        translation_vi=data.get("translation_vi"),
        difficulty=int(data.get("difficulty") or 1),
        order_number=int(data.get("order_number") or 0),
        total_questions=0,
        is_active=bool(data.get("is_active", True)),
        audio_url=data.get("audio_url"),
    )
    db.session.add(exercise)
    db.session.commit()
    return jsonify({"data": exercise.to_dict(include_transcript=True, include_audio_text=True)}), 201


@bp.put("/<int:exercise_id>")
@admin_required
def update_exercise(exercise_id):
    exercise = ListeningExercise.query.get(exercise_id)
    if exercise is None:
        return err("Khong tim thay bai luyen nghe", 404)
    data = get_json()
    msg = _validate_exercise(data, partial=True)
    if msg:
        return err(msg, 400)
    for field in ("lesson_id", "title", "description", "level", "audio_text",
                  "transcript_jp", "transcript_romaji", "translation_vi",
                  "difficulty", "order_number", "is_active", "audio_url"):
        if field in data:
            value = data[field]
            if isinstance(value, str):
                value = value.strip()
                if field == "level":
                    value = value.upper()
            setattr(exercise, field, value)
    _sync_total(exercise)
    db.session.commit()
    return jsonify({"data": exercise.to_dict(include_transcript=True, include_audio_text=True)}), 200


@bp.delete("/<int:exercise_id>")
@admin_required
def delete_exercise(exercise_id):
    exercise = ListeningExercise.query.get(exercise_id)
    if exercise is None:
        return err("Khong tim thay bai luyen nghe", 404)
    # Chan xoa neu bai da co luot luyen nghe: tranh mat lich su hoc.
    if ListeningAttempt.query.filter_by(exercise_id=exercise_id).count() > 0:
        return err(
            "Khong the xoa bai luyen nghe da co luot luyen nghe. Hay tat hien thi (is_active=false) thay vi xoa.",
            400,
        )
    db.session.delete(exercise)
    db.session.commit()
    return jsonify({"data": {"message": "Da xoa bai luyen nghe"}}), 200


# ------------------------------------------------------------------ admin: cau hoi
@bp.get("/<int:exercise_id>/questions")
@admin_required
def list_questions_admin(exercise_id):
    """Admin xem cau hoi kem dap an dung + transcript (khac route luyen nghe)."""
    exercise = ListeningExercise.query.get(exercise_id)
    if exercise is None:
        return err("Khong tim thay bai luyen nghe", 404)
    page, per_page = pagination_params()
    items, meta = paginate(
        ListeningQuestion.query.filter_by(exercise_id=exercise_id).order_by(ListeningQuestion.id),
        page, per_page,
    )
    return jsonify({
        "data": [q.to_dict(include_correct=True) for q in items], "meta": meta,
    }), 200


@bp.post("/<int:exercise_id>/questions")
@admin_required
def create_question(exercise_id):
    exercise = ListeningExercise.query.get(exercise_id)
    if exercise is None:
        return err("Khong tim thay bai luyen nghe", 404)
    data = get_json()
    if not (data.get("question_text") or "").strip():
        return err("question_text la bat buoc", 400)
    options, opt_err = parse_options_payload(data)
    if opt_err:
        return err(opt_err, 400)
    q = ListeningQuestion(
        exercise_id=exercise_id,
        question_text=data["question_text"].strip(),
        explanation=data.get("explanation"),
    )
    db.session.add(q)
    db.session.flush()
    for opt_text, is_ok in options or []:
        db.session.add(ListeningOption(
            question_id=q.id, option_text=opt_text, is_correct=is_ok))
    _sync_total(exercise)
    db.session.commit()
    return jsonify({"data": q.to_dict(include_correct=True)}), 201


@bp.put("/questions/<int:question_id>")
@admin_required
def update_question(question_id):
    q = ListeningQuestion.query.get(question_id)
    if q is None:
        return err("Khong tim thay cau hoi", 404)
    data = get_json()
    options, opt_err = parse_options_payload(data)
    if opt_err:
        return err(opt_err, 400)
    if options is not None and ListeningAnswer.query.filter_by(
            question_id=question_id).count() > 0:
        return err("Khong the thay phuong an cua cau hoi da co nguoi tra loi.", 400)
    if "question_text" in data:
        if not (data.get("question_text") or "").strip():
            return err("question_text khong duoc de trong", 400)
        q.question_text = data["question_text"].strip()
    if "explanation" in data:
        q.explanation = data["explanation"]
    if options is not None:
        ListeningOption.query.filter_by(question_id=q.id).delete(
            synchronize_session=False)
        db.session.flush()
        for opt_text, is_ok in options:
            db.session.add(ListeningOption(
                question_id=q.id, option_text=opt_text, is_correct=is_ok))
    db.session.commit()
    return jsonify({"data": q.to_dict(include_correct=True)}), 200


@bp.delete("/questions/<int:question_id>")
@admin_required
def delete_question(question_id):
    q = ListeningQuestion.query.get(question_id)
    if q is None:
        return err("Khong tim thay cau hoi", 404)
    if ListeningAnswer.query.filter_by(question_id=question_id).count() > 0:
        return err("Khong the xoa cau hoi da co nguoi tra loi trong luot luyen nghe.", 400)
    exercise = q.exercise
    db.session.delete(q)
    db.session.flush()
    if exercise is not None:
        _sync_total(exercise)
    db.session.commit()
    return jsonify({"data": {"message": "Da xoa cau hoi"}}), 200


# ------------------------------------------------------------------ admin: phuong an
@bp.post("/questions/<int:question_id>/options")
@admin_required
def create_option(question_id):
    q = ListeningQuestion.query.get(question_id)
    if q is None:
        return err("Khong tim thay cau hoi", 404)
    data = get_json()
    if not (data.get("option_text") or "").strip():
        return err("option_text la bat buoc", 400)
    is_correct = bool(data.get("is_correct", False))
    if is_correct:
        ListeningOption.query.filter_by(
            question_id=question_id, is_correct=True).update(
            {"is_correct": False}, synchronize_session=False)
    opt = ListeningOption(
        question_id=question_id,
        option_text=data["option_text"].strip(),
        is_correct=is_correct,
    )
    db.session.add(opt)
    db.session.commit()
    return jsonify({"data": opt.to_dict(include_correct=True)}), 201


@bp.put("/options/<int:option_id>")
@admin_required
def update_option(option_id):
    opt = ListeningOption.query.get(option_id)
    if opt is None:
        return err("Khong tim thay phuong an", 404)
    data = get_json()
    if "option_text" in data:
        if not (data.get("option_text") or "").strip():
            return err("option_text khong duoc de trong", 400)
        opt.option_text = data["option_text"].strip()
    if "is_correct" in data:
        if bool(data["is_correct"]):
            ListeningOption.query.filter(
                ListeningOption.question_id == opt.question_id,
                ListeningOption.id != opt.id,
                ListeningOption.is_correct.is_(True),
            ).update({"is_correct": False}, synchronize_session=False)
        opt.is_correct = bool(data["is_correct"])
    db.session.commit()
    return jsonify({"data": opt.to_dict(include_correct=True)}), 200


@bp.delete("/options/<int:option_id>")
@admin_required
def delete_option(option_id):
    opt = ListeningOption.query.get(option_id)
    if opt is None:
        return err("Khong tim thay phuong an", 404)
    if ListeningAnswer.query.filter_by(selected_option_id=option_id).count() > 0:
        return err("Khong the xoa phuong an da duoc chon trong luot luyen nghe.", 400)
    db.session.delete(opt)
    db.session.commit()
    return jsonify({"data": {"message": "Da xoa phuong an"}}), 200
