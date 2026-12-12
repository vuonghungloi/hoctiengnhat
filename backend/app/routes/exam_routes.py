"""De thi thu N5 + cham diem tu dong.
Quy tac an toan quan trong:
- GET /exams/{id} (khi lam bai) KHONG BAO GIO tra is_correct hay explanation.
  Dap an dung chi duoc cham o backend khi nop bai va chi tra ve sau khi nop.
- Diem = so cau dung / tong so cau * 100 (phan tram), dat khi >= pass_score.
- Xoa de thi: chan neu de da co luot lam bai (bat ke in_progress hay submitted),
  tranh mat lich su thi cua hoc vien. Chi xoa duoc de chua ai lam.
"""
from datetime import datetime, timezone

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from app.models import (
    Exam, ExamAnswer, ExamAttempt, Question, QuestionOption, User, db,
)
from app.utils.decorators import admin_required
from app.utils.helpers import (
    err, get_json, paginate, pagination_params, parse_options_payload,
)

bp = Blueprint("exams", __name__, url_prefix="/api/v1/exams")

QUESTION_TYPES = ("vocab", "grammar", "kanji", "alphabet")


def _sync_total(exam):
    exam.total_questions = Question.query.filter_by(exam_id=exam.id).count()


def _current_user_id():
    try:
        return int(get_jwt_identity())
    except (TypeError, ValueError):
        return None


def _attempt_results(attempt):
    """Chi tiet tung cau cua 1 luot da nop (kem dap an dung + giai thich)."""
    answers = (
        ExamAnswer.query.filter_by(attempt_id=attempt.id)
        .order_by(ExamAnswer.id)
        .all()
    )
    return [a.to_dict(include_correct=True) for a in answers]


# ------------------------------------------------------------------ public
@bp.get("")
def list_exams():
    page, per_page = pagination_params()
    items, meta = paginate(Exam.query.order_by(Exam.id), page, per_page)
    return jsonify({"data": [x.to_dict() for x in items], "meta": meta}), 200


# ------------------------------------------------------------------ lam bai
@bp.get("/history")
@jwt_required()
def list_history():
    uid = _current_user_id()
    page, per_page = pagination_params()
    query = (
        ExamAttempt.query.filter_by(user_id=uid)
        .order_by(ExamAttempt.started_at.desc(), ExamAttempt.id.desc())
    )
    items, meta = paginate(query, page, per_page)
    return jsonify({"data": [x.to_dict() for x in items], "meta": meta}), 200


@bp.get("/history/<int:attempt_id>")
@jwt_required()
def get_history_attempt(attempt_id):
    uid = _current_user_id()
    attempt = ExamAttempt.query.get(attempt_id)
    if attempt is None:
        return err("Khong tim thay luot thi", 404)
    if attempt.user_id != uid:
        return err("Khong co quyen xem luot thi cua nguoi khac", 403)
    data = attempt.to_dict()
    data["results"] = _attempt_results(attempt) if attempt.status == "submitted" else []
    return jsonify({"data": data}), 200


@bp.get("/<int:exam_id>")
@jwt_required()
def get_exam_for_taking(exam_id):
    exam = Exam.query.get(exam_id)
    if exam is None:
        return err("Khong tim thay de thi", 404)
    if not exam.is_active:
        return err("De thi nay dang tam dung", 400)
    # KHONG truyen include_correct: cau hoi + phuong an khong kem dap an dung.
    # shuffle_options: xao tron thu tu phuong an moi lan tai de, dap an dung
    # khong con luon o vi tri dau tien (cham theo selected_option_id nhu cu).
    return jsonify({"data": exam.to_dict(include_questions=True,
                                          shuffle_options=True)}), 200


@bp.post("/<int:exam_id>/start")
@jwt_required()
def start_exam(exam_id):
    uid = _current_user_id()
    exam = Exam.query.get(exam_id)
    if exam is None:
        return err("Khong tim thay de thi", 404)
    if not exam.is_active:
        return err("De thi nay dang tam dung", 400)
    if not exam.questions:
        return err("De thi chua co cau hoi", 400)
    # Moi user + de chi co 1 luot dang lam: dung lai luot cu neu co.
    existing = ExamAttempt.query.filter_by(
        user_id=uid, exam_id=exam_id, status="in_progress"
    ).first()
    if existing is not None:
        return jsonify({"data": existing.to_dict()}), 200
    attempt = ExamAttempt(user_id=uid, exam_id=exam_id, status="in_progress")
    db.session.add(attempt)
    db.session.commit()
    return jsonify({"data": attempt.to_dict()}), 201


@bp.post("/<int:exam_id>/submit")
@jwt_required()
def submit_exam(exam_id):
    uid = _current_user_id()
    data = get_json()
    attempt_id = data.get("attempt_id")
    if not attempt_id:
        return err("attempt_id la bat buoc", 400)
    attempt = ExamAttempt.query.get(attempt_id)
    if attempt is None:
        return err("Khong tim thay luot thi", 404)
    if attempt.exam_id != exam_id:
        return err("Luot thi khong thuoc de thi nay", 400)
    if attempt.user_id != uid:
        return err("Khong co quyen nop luot thi cua nguoi khac", 403)
    if attempt.status == "submitted":
        return err("Luot thi nay da nop roi", 400)

    exam = Exam.query.get(exam_id)
    questions = sorted(exam.questions, key=lambda q: q.id)
    q_by_id = {q.id: q for q in questions}
    answers = data.get("answers") or []
    if not isinstance(answers, list):
        return err("answers phai la danh sach", 400)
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
            return err(f"Cau hoi {qid} khong thuoc de thi nay", 400)
        opt_id = ans.get("selected_option_id")
        if opt_id is not None:
            opt = QuestionOption.query.get(opt_id)
            if opt is None or opt.question_id != qid:
                return err(f"Dap an {opt_id} khong thuoc cau hoi {qid}", 400)
        submitted[qid] = opt_id

    # Cham diem o backend: so cau dung / tong so cau * 100.
    correct = 0
    results = []
    for q in questions:
        opt_id = submitted.get(q.id)
        correct_opt = next((o for o in q.options if o.is_correct), None)
        is_ok = bool(opt_id is not None and correct_opt is not None and opt_id == correct_opt.id)
        if is_ok:
            correct += 1
        db.session.add(ExamAnswer(
            attempt_id=attempt.id, question_id=q.id,
            selected_option_id=opt_id, is_correct=is_ok,
        ))
    total = len(questions)
    score = round(correct / total * 100, 2) if total else 0.0
    attempt.score = score
    attempt.status = "submitted"
    attempt.submitted_at = datetime.now(timezone.utc)
    db.session.commit()

    db.session.refresh(attempt)
    return jsonify({
        "data": {
            "attempt_id": attempt.id,
            "exam_id": exam.id,
            "exam_title": exam.title,
            "score": score,
            "total": total,
            "correct": correct,
            "passed": score >= float(exam.pass_score),
            "pass_score": float(exam.pass_score),
            "submitted_at": attempt.submitted_at.isoformat(),
            "results": _attempt_results(attempt),
        }
    }), 200


# ------------------------------------------------------------------ admin: de thi
def _validate_exam(data, partial=False):
    required = ("title",)
    for field in required:
        if field in data:
            if not (data.get(field) or "").strip():
                return f"{field} khong duoc de trong"
        elif not partial:
            return f"{field} la bat buoc"
    # duration_minutes: so nguyen duong. Gui 0/am thi 400, KHONG am
    # tham doi thanh 30 nhu truoc (chi mac dinh 30 khi khong gui).
    if "duration_minutes" in data and data.get("duration_minutes") is not None:
        value = data["duration_minutes"]
        if isinstance(value, bool) or not isinstance(value, int) or value < 1:
            return "duration_minutes phai la so nguyen duong (phut)"
    # pass_score: thang phan tram 0-100.
    if "pass_score" in data and data.get("pass_score") is not None:
        value = data["pass_score"]
        if isinstance(value, bool):
            return "pass_score khong hop le"
        try:
            score = float(value)
        except (TypeError, ValueError):
            return "pass_score khong hop le"
        if score < 0 or score > 100:
            return "pass_score phai trong khoang 0-100"
    return None


@bp.post("")
@admin_required
def create_exam():
    data = get_json()
    msg = _validate_exam(data)
    if msg:
        return err(msg, 400)
    exam = Exam(
        title=data["title"].strip(),
        description=data.get("description"),
        duration_minutes=data.get("duration_minutes") or 30,
        total_questions=0,
        pass_score=float(data.get("pass_score") if data.get("pass_score") is not None else 60),
        is_active=bool(data.get("is_active", True)),
    )
    db.session.add(exam)
    db.session.commit()
    return jsonify({"data": exam.to_dict()}), 201


@bp.put("/<int:exam_id>")
@admin_required
def update_exam(exam_id):
    exam = Exam.query.get(exam_id)
    if exam is None:
        return err("Khong tim thay de thi", 404)
    data = get_json()
    msg = _validate_exam(data, partial=True)
    if msg:
        return err(msg, 400)
    for field in ("title", "description", "duration_minutes", "pass_score", "is_active"):
        if field in data:
            value = data[field]
            if isinstance(value, str):
                value = value.strip()
            setattr(exam, field, value)
    _sync_total(exam)
    db.session.commit()
    return jsonify({"data": exam.to_dict()}), 200


@bp.delete("/<int:exam_id>")
@admin_required
def delete_exam(exam_id):
    exam = Exam.query.get(exam_id)
    if exam is None:
        return err("Khong tim thay de thi", 404)
    # Chan xoa neu de da co luot lam bai (ke ca dang lam do): tranh mat lich su thi.
    if ExamAttempt.query.filter_by(exam_id=exam_id).count() > 0:
        return err(
            "Khong the xoa de thi da co luot lam bai. Hay tat hien thi (is_active=false) thay vi xoa.",
            400,
        )
    db.session.delete(exam)
    db.session.commit()
    return jsonify({"data": {"message": "Da xoa de thi"}}), 200


# ------------------------------------------------------------------ admin: cau hoi
def _validate_question(data, partial=False):
    if "question_text" in data:
        if not (data.get("question_text") or "").strip():
            return "question_text khong duoc de trong"
    elif not partial:
        return "question_text la bat buoc"
    if "question_type" in data and data.get("question_type") not in QUESTION_TYPES:
        return "question_type phai la vocab / grammar / kanji / alphabet"
    return None


@bp.post("/<int:exam_id>/questions")
@admin_required
def create_question(exam_id):
    exam = Exam.query.get(exam_id)
    if exam is None:
        return err("Khong tim thay de thi", 404)
    data = get_json()
    msg = _validate_question(data)
    if msg:
        return err(msg, 400)
    # Gui kem options thi phai dung 1 dap an dung (0 hoac 2+ -> 400).
    options, opt_err = parse_options_payload(data)
    if opt_err:
        return err(opt_err, 400)
    q = Question(
        exam_id=exam_id,
        question_text=data["question_text"].strip(),
        question_type=data.get("question_type") or "vocab",
        audio_url=data.get("audio_url"),
        explanation=data.get("explanation"),
        points=float(data.get("points") or 1),
    )
    db.session.add(q)
    db.session.flush()
    for opt_text, is_ok in options or []:
        db.session.add(QuestionOption(
            question_id=q.id, option_text=opt_text, is_correct=is_ok))
    _sync_total(exam)
    db.session.commit()
    return jsonify({"data": q.to_dict(include_correct=True)}), 201


@bp.put("/questions/<int:question_id>")
@admin_required
def update_question(question_id):
    q = Question.query.get(question_id)
    if q is None:
        return err("Khong tim thay cau hoi", 404)
    data = get_json()
    msg = _validate_question(data, partial=True)
    if msg:
        return err(msg, 400)
    options, opt_err = parse_options_payload(data)
    if opt_err:
        return err(opt_err, 400)
    if options is not None and ExamAnswer.query.filter_by(
            question_id=question_id).count() > 0:
        return err("Khong the thay phuong an cua cau hoi da co nguoi tra loi.", 400)
    for field in ("question_text", "question_type", "audio_url", "explanation", "points"):
        if field in data:
            value = data[field]
            if isinstance(value, str):
                value = value.strip()
            setattr(q, field, value)
    if options is not None:
        # Thay toan bo phuong an trong cung transaction.
        QuestionOption.query.filter_by(question_id=q.id).delete(
            synchronize_session=False)
        db.session.flush()
        for opt_text, is_ok in options:
            db.session.add(QuestionOption(
                question_id=q.id, option_text=opt_text, is_correct=is_ok))
    db.session.commit()
    return jsonify({"data": q.to_dict(include_correct=True)}), 200


@bp.delete("/questions/<int:question_id>")
@admin_required
def delete_question(question_id):
    q = Question.query.get(question_id)
    if q is None:
        return err("Khong tim thay cau hoi", 404)
    if ExamAnswer.query.filter_by(question_id=question_id).count() > 0:
        return err("Khong the xoa cau hoi da co nguoi tra loi trong luot thi.", 400)
    exam = q.exam
    db.session.delete(q)
    db.session.flush()
    if exam is not None:
        _sync_total(exam)
    db.session.commit()
    return jsonify({"data": {"message": "Da xoa cau hoi"}}), 200


@bp.get("/<int:exam_id>/questions")
@admin_required
def list_questions_admin(exam_id):
    """Admin xem cau hoi kem dap an dung (khac route lam bai cua hoc vien)."""
    exam = Exam.query.get(exam_id)
    if exam is None:
        return err("Khong tim thay de thi", 404)
    page, per_page = pagination_params()
    items, meta = paginate(
        Question.query.filter_by(exam_id=exam_id).order_by(Question.id), page, per_page
    )
    return jsonify({
        "data": [q.to_dict(include_correct=True) for q in items], "meta": meta,
    }), 200


# ------------------------------------------------------------------ admin: phuong an
@bp.post("/questions/<int:question_id>/options")
@admin_required
def create_option(question_id):
    q = Question.query.get(question_id)
    if q is None:
        return err("Khong tim thay cau hoi", 404)
    data = get_json()
    if not (data.get("option_text") or "").strip():
        return err("option_text la bat buoc", 400)
    is_correct = bool(data.get("is_correct", False))
    if is_correct:
        # Giu bat bien "toi da 1 dap an dung": ha cac phuong an dung
        # cu trong cung transaction thay vi tao cau 2 dap an dung.
        QuestionOption.query.filter_by(
            question_id=question_id, is_correct=True).update(
            {"is_correct": False}, synchronize_session=False)
    opt = QuestionOption(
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
    opt = QuestionOption.query.get(option_id)
    if opt is None:
        return err("Khong tim thay phuong an", 404)
    data = get_json()
    if "option_text" in data:
        if not (data.get("option_text") or "").strip():
            return err("option_text khong duoc de trong", 400)
        opt.option_text = data["option_text"].strip()
    if "is_correct" in data:
        if bool(data["is_correct"]):
            QuestionOption.query.filter(
                QuestionOption.question_id == opt.question_id,
                QuestionOption.id != opt.id,
                QuestionOption.is_correct.is_(True),
            ).update({"is_correct": False}, synchronize_session=False)
        opt.is_correct = bool(data["is_correct"])
    db.session.commit()
    return jsonify({"data": opt.to_dict(include_correct=True)}), 200


@bp.delete("/options/<int:option_id>")
@admin_required
def delete_option(option_id):
    opt = QuestionOption.query.get(option_id)
    if opt is None:
        return err("Khong tim thay phuong an", 404)
    if ExamAnswer.query.filter_by(selected_option_id=option_id).count() > 0:
        return err("Khong the xoa phuong an da duoc chon trong luot thi.", 400)
    db.session.delete(opt)
    db.session.commit()
    return jsonify({"data": {"message": "Da xoa phuong an"}}), 200
