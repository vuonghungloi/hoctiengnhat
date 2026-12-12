"""Models - Japanese N5 Learning (SQLite dev / PostgreSQL deploy, cung 1 model)."""
import random
from datetime import datetime, timezone

from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

JLPT_LEVELS = ("N5", "N4", "N3", "N2", "N1")


class User(db.Model):
    """Nguoi dung. Role chi co 2 gia tri: USER / ADMIN (khong tach bang roles)."""

    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    email = db.Column(db.String(100), unique=True, nullable=False)
    # Chi luu hash bcrypt, KHONG BAO GIO luu mat khau dang text thuong.
    password_hash = db.Column(db.String(255), nullable=False)
    full_name = db.Column(db.String(100), nullable=True)
    role = db.Column(db.String(20), nullable=False, default="USER")
    status = db.Column(db.String(20), nullable=False, default="active")
    created_at = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    def to_dict(self):
        # Chu y: KHONG bao gio tra password_hash ra API.
        return {
            "id": self.id,
            "username": self.username,
            "email": self.email,
            "full_name": self.full_name,
            "role": self.role,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Lesson(db.Model):
    """Bai hoc (vd: Hiragana, Tu vung chao hoi...)."""

    __tablename__ = "lessons"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, nullable=True)
    lesson_type = db.Column(db.String(30), nullable=True)  # alphabet/vocabulary/...
    level = db.Column(db.String(10), nullable=False, default="N5")
    order_number = db.Column(db.Integer, nullable=False, default=0)
    is_active = db.Column(db.Boolean, nullable=False, default=True)

    vocabulary = db.relationship(
        "Vocabulary", backref="lesson", lazy=True, foreign_keys="Vocabulary.lesson_id"
    )
    grammar = db.relationship(
        "Grammar", backref="lesson", lazy=True, foreign_keys="Grammar.lesson_id"
    )
    kanji = db.relationship(
        "Kanji", backref="lesson", lazy=True, foreign_keys="Kanji.lesson_id"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "description": self.description,
            "lesson_type": self.lesson_type,
            "level": self.level,
            "order_number": self.order_number,
            "is_active": self.is_active,
        }


class Alphabet(db.Model):
    """Mot ky tu Hiragana/Katakana. Doc lap voi lessons (theo thiet ke goc)."""

    __tablename__ = "alphabets"

    id = db.Column(db.Integer, primary_key=True)
    character = db.Column(db.String(20), nullable=False)
    romaji = db.Column(db.String(30), nullable=False)
    meaning_vi = db.Column(db.String(100), nullable=True)  # goi y cach doc tieng Viet
    alphabet_type = db.Column(db.String(20), nullable=False)  # HIRAGANA / KATAKANA
    group_name = db.Column(db.String(30), nullable=True)  # a/k/s/t/n/h/m/y/r/w
    audio_url = db.Column(db.String(255), nullable=True)  # MVP: null, dung Web Speech API

    def to_dict(self):
        return {
            "id": self.id,
            "character": self.character,
            "romaji": self.romaji,
            "meaning_vi": self.meaning_vi,
            "alphabet_type": self.alphabet_type,
            "group_name": self.group_name,
            "audio_url": self.audio_url,
        }


class Vocabulary(db.Model):
    """Tu vung N5: tieng Nhat - Hiragana - Romaji - nghia tieng Viet - vi du."""

    __tablename__ = "vocabulary"

    id = db.Column(db.Integer, primary_key=True)
    lesson_id = db.Column(db.Integer, db.ForeignKey("lessons.id"), nullable=True)
    japanese = db.Column(db.String(100), nullable=False)
    hiragana = db.Column(db.String(100), nullable=False)
    romaji = db.Column(db.String(100), nullable=False)
    meaning_vi = db.Column(db.String(255), nullable=False)
    word_type = db.Column(db.String(50), nullable=True)  # danh tu/dong tu/tinh tu/...
    level = db.Column(db.String(10), nullable=False, default="N5", index=True)
    example_jp = db.Column(db.Text, nullable=True)
    example_romaji = db.Column(db.Text, nullable=True)
    example_vi = db.Column(db.Text, nullable=True)
    audio_url = db.Column(db.String(255), nullable=True)  # MVP: null

    def to_dict(self):
        return {
            "id": self.id,
            "lesson_id": self.lesson_id,
            "level": self.level or "N5",
            "japanese": self.japanese,
            "hiragana": self.hiragana,
            "romaji": self.romaji,
            "meaning_vi": self.meaning_vi,
            "word_type": self.word_type,
            "example_jp": self.example_jp,
            "example_romaji": self.example_romaji,
            "example_vi": self.example_vi,
            "audio_url": self.audio_url,
        }


class Grammar(db.Model):
    """Mau ngu phap N5: mau cau - Romaji - nghia tieng Viet - giai thich - vi du."""

    __tablename__ = "grammar"

    id = db.Column(db.Integer, primary_key=True)
    lesson_id = db.Column(db.Integer, db.ForeignKey("lessons.id"), nullable=True)
    grammar_pattern = db.Column(db.String(150), nullable=False)
    romaji = db.Column(db.String(150), nullable=True)
    meaning_vi = db.Column(db.Text, nullable=False)
    explanation = db.Column(db.Text, nullable=True)
    level = db.Column(db.String(10), nullable=False, default="N5", index=True)
    example_jp = db.Column(db.Text, nullable=True)
    example_romaji = db.Column(db.Text, nullable=True)
    example_vi = db.Column(db.Text, nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "lesson_id": self.lesson_id,
            "level": self.level or "N5",
            "grammar_pattern": self.grammar_pattern,
            "romaji": self.romaji,
            "meaning_vi": self.meaning_vi,
            "explanation": self.explanation,
            "example_jp": self.example_jp,
            "example_romaji": self.example_romaji,
            "example_vi": self.example_vi,
        }


class Kanji(db.Model):
    """Han tu N5: chu Kanji - nghia - am On / am Kun - so net - vi du."""

    __tablename__ = "kanji"

    id = db.Column(db.Integer, primary_key=True)
    lesson_id = db.Column(db.Integer, db.ForeignKey("lessons.id"), nullable=True)
    character = db.Column(db.String(10), nullable=False)
    meaning_vi = db.Column(db.String(150), nullable=False)
    onyomi = db.Column(db.String(100), nullable=True)
    kunyomi = db.Column(db.String(100), nullable=True)
    # Romaji cua am On/Kun + cau vi du: nut "Hien Romaji" o tab Kanji
    # (Nang cao) va trang Kanji N5 doc 3 truong nay.
    onyomi_romaji = db.Column(db.String(100), nullable=True)
    kunyomi_romaji = db.Column(db.String(100), nullable=True)
    stroke_count = db.Column(db.Integer, nullable=False)
    level = db.Column(db.String(10), nullable=False, default="N5", index=True)
    example = db.Column(db.Text, nullable=True)
    example_romaji = db.Column(db.Text, nullable=True)
    audio_url = db.Column(db.String(255), nullable=True)  # MVP: null

    def to_dict(self):
        return {
            "id": self.id,
            "lesson_id": self.lesson_id,
            "level": self.level or "N5",
            "character": self.character,
            "meaning_vi": self.meaning_vi,
            "onyomi": self.onyomi,
            "kunyomi": self.kunyomi,
            "onyomi_romaji": self.onyomi_romaji,
            "kunyomi_romaji": self.kunyomi_romaji,
            "stroke_count": self.stroke_count,
            "example": self.example,
            "example_romaji": self.example_romaji,
            "audio_url": self.audio_url,
        }


class Exam(db.Model):
    """De thi thu N5: tieu de, thoi gian (phut), diem dat (phan tram)."""

    __tablename__ = "exams"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, nullable=True)
    duration_minutes = db.Column(db.Integer, nullable=False, default=30)
    total_questions = db.Column(db.Integer, nullable=False, default=0)
    pass_score = db.Column(db.Numeric(5, 2), nullable=False, default=60)
    is_active = db.Column(db.Boolean, nullable=False, default=True)

    questions = db.relationship(
        "Question", backref="exam", lazy=True,
        cascade="all, delete-orphan",
    )
    attempts = db.relationship("ExamAttempt", backref="exam", lazy=True)

    def to_dict(self, include_questions=False, include_correct=False,
                shuffle_options=False):
        data = {
            "id": self.id,
            "title": self.title,
            "description": self.description,
            "duration_minutes": self.duration_minutes,
            "total_questions": self.total_questions,
            "pass_score": float(self.pass_score) if self.pass_score is not None else None,
            "is_active": self.is_active,
        }
        if include_questions:
            data["questions"] = [
                q.to_dict(include_correct=include_correct,
                          shuffle_options=shuffle_options)
                for q in sorted(self.questions, key=lambda x: x.id)
            ]
        return data


class Question(db.Model):
    """Cau hoi trac nghiem trong 1 de thi."""

    __tablename__ = "questions"

    id = db.Column(db.Integer, primary_key=True)
    exam_id = db.Column(db.Integer, db.ForeignKey("exams.id"), nullable=False)
    question_text = db.Column(db.Text, nullable=False)
    question_type = db.Column(db.String(30), nullable=False, default="vocab")
    # vocab / grammar / kanji / alphabet
    audio_url = db.Column(db.String(255), nullable=True)
    explanation = db.Column(db.Text, nullable=True)
    points = db.Column(db.Numeric(5, 2), nullable=False, default=1)

    options = db.relationship(
        "QuestionOption", backref="question", lazy=True,
        cascade="all, delete-orphan",
    )

    def to_dict(self, include_correct=False, shuffle_options=False):
        options = sorted(self.options, key=lambda x: x.id)
        # Xao tron thu tu hien thi khi lam bai: dap an dung trong DB/seed
        # thuong nam dau tien, khong xao thi chon toan dap an dau la 100 diem.
        # Chi xao khi hoc vien lam bai (khong include_correct); admin xem
        # kem dap an dung thi giu thu tu goc. ID phuong an khong doi nen
        # cham diem theo selected_option_id van dung nhu cu.
        if shuffle_options and not include_correct:
            options = random.sample(options, len(options))
        data = {
            "id": self.id,
            "exam_id": self.exam_id,
            "question_text": self.question_text,
            "question_type": self.question_type,
            "audio_url": self.audio_url,
            "points": float(self.points) if self.points is not None else None,
            "options": [
                o.to_dict(include_correct=include_correct) for o in options
            ],
        }
        # Giai thich chi tra khi admin xem hoac sau khi nop bai (no se lo dap an).
        if include_correct:
            data["explanation"] = self.explanation
        return data


class QuestionOption(db.Model):
    """1 phuong an tra loi. Moi cau hoi co dung 1 dap an dung."""

    __tablename__ = "question_options"

    id = db.Column(db.Integer, primary_key=True)
    question_id = db.Column(db.Integer, db.ForeignKey("questions.id"), nullable=False)
    option_text = db.Column(db.Text, nullable=False)
    is_correct = db.Column(db.Boolean, nullable=False, default=False)

    def to_dict(self, include_correct=False):
        data = {"id": self.id, "question_id": self.question_id, "option_text": self.option_text}
        if include_correct:
            data["is_correct"] = self.is_correct
        return data


class ExamAttempt(db.Model):
    """1 luot lam bai cua 1 nguoi dung tren 1 de thi."""

    __tablename__ = "exam_attempts"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    exam_id = db.Column(db.Integer, db.ForeignKey("exams.id"), nullable=False)
    score = db.Column(db.Numeric(5, 2), nullable=True)  # phan tram 0-100, chi co sau khi nop
    started_at = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )
    submitted_at = db.Column(db.DateTime, nullable=True)
    status = db.Column(db.String(20), nullable=False, default="in_progress")

    answers = db.relationship(
        "ExamAnswer", backref="attempt", lazy=True, cascade="all, delete-orphan"
    )
    user = db.relationship("User", backref="exam_attempts", lazy=True)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "exam_id": self.exam_id,
            "exam_title": self.exam.title if self.exam else None,
            "score": float(self.score) if self.score is not None else None,
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "submitted_at": self.submitted_at.isoformat() if self.submitted_at else None,
            "status": self.status,
        }


class ExamAnswer(db.Model):
    """1 cau tra loi trong 1 luot thi."""

    __tablename__ = "exam_answers"

    id = db.Column(db.Integer, primary_key=True)
    attempt_id = db.Column(db.Integer, db.ForeignKey("exam_attempts.id"), nullable=False)
    question_id = db.Column(db.Integer, db.ForeignKey("questions.id"), nullable=False)
    selected_option_id = db.Column(
        db.Integer, db.ForeignKey("question_options.id"), nullable=True
    )
    is_correct = db.Column(db.Boolean, nullable=False, default=False)

    question = db.relationship("Question", lazy=True)
    selected_option = db.relationship(
        "QuestionOption", lazy=True, foreign_keys=[selected_option_id]
    )

    def to_dict(self, include_correct=False):
        q = self.question
        correct_opt = None
        if q is not None:
            correct_opt = next((o for o in q.options if o.is_correct), None)
        data = {
            "id": self.id,
            "attempt_id": self.attempt_id,
            "question_id": self.question_id,
            "question_text": q.question_text if q else None,
            "question_type": q.question_type if q else None,
            "selected_option_id": self.selected_option_id,
            "selected_option_text": self.selected_option.option_text if self.selected_option else None,
            "is_correct": self.is_correct,
        }
        if include_correct:
            data["correct_option_id"] = correct_opt.id if correct_opt else None
            data["correct_option_text"] = correct_opt.option_text if correct_opt else None
            data["explanation"] = q.explanation if q else None
            data["options"] = [o.to_dict() for o in sorted(q.options, key=lambda x: x.id)] if q else []
        return data


PROGRESS_STATUSES = ("NOT_STARTED", "IN_PROGRESS", "COMPLETED")


# ------------------------------------------------------------------ luyen nghe
class ListeningExercise(db.Model):
    """Bai luyen nghe N5: doan hoi thoai / cau tieng Nhat de nghe.
    QUYET DINH AM THANH: khong co file mp3 trong du an. Am thanh do
    trinh duyet tao bang Web Speech API (speechSynthesis, ja-JP, toc do
    cham ~0.7) doc audio_text. audio_url de NULL de sau nay upload mp3
    neu co, nhung khong co gi phu thuoc vao no.
    transcript_* CHI tra sau khi nop bai (xem route submit), neu lo
    truoc thi bai nghe mat y nghia."""

    __tablename__ = "listening_exercises"

    id = db.Column(db.Integer, primary_key=True)
    lesson_id = db.Column(db.Integer, db.ForeignKey("lessons.id"), nullable=True)
    title = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, nullable=True)
    level = db.Column(db.String(10), nullable=False, default="N5")
    audio_text = db.Column(db.Text, nullable=False)  # tieng Nhat de doc thanh tieng
    transcript_jp = db.Column(db.Text, nullable=False)
    transcript_romaji = db.Column(db.Text, nullable=True)
    translation_vi = db.Column(db.Text, nullable=True)
    difficulty = db.Column(db.Integer, nullable=False, default=1)  # 1-3
    order_number = db.Column(db.Integer, nullable=False, default=0)
    total_questions = db.Column(db.Integer, nullable=False, default=0)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    audio_url = db.Column(db.String(255), nullable=True)  # tuong lai: mp3 upload

    questions = db.relationship(
        "ListeningQuestion", backref="exercise", lazy=True,
        cascade="all, delete-orphan",
    )
    attempts = db.relationship("ListeningAttempt", backref="exercise", lazy=True)

    def to_dict(self, include_questions=False, include_correct=False,
                include_transcript=False, shuffle_options=False,
                include_audio_text=False):
        data = {
            "id": self.id,
            "lesson_id": self.lesson_id,
            "title": self.title,
            "description": self.description,
            "level": self.level,
            "difficulty": self.difficulty,
            "order_number": self.order_number,
            "total_questions": self.total_questions,
            "is_active": self.is_active,
            "audio_url": self.audio_url,
        }
        # QA-02: audio_text la noi dung bai nghe (doc len la lo dap an),
        # nen danh sach public KHONG duoc tra. Chi tra khi hoc vien da
        # dang nhap mo chi tiet bai de nghe (frontend can doc thanh tieng
        # bang Web Speech API) hoac admin xem/sua bai.
        if include_audio_text:
            data["audio_text"] = self.audio_text
        # Chi tra transcript khi admin xem hoac sau khi nop bai.
        if include_transcript:
            data["transcript_jp"] = self.transcript_jp
            data["transcript_romaji"] = self.transcript_romaji
            data["translation_vi"] = self.translation_vi
        if include_questions:
            data["questions"] = [
                q.to_dict(include_correct=include_correct,
                          shuffle_options=shuffle_options)
                for q in sorted(self.questions, key=lambda x: x.id)
            ]
        return data


class ListeningQuestion(db.Model):
    """Cau hoi nghe hieu cua 1 bai luyen nghe."""

    __tablename__ = "listening_questions"

    id = db.Column(db.Integer, primary_key=True)
    exercise_id = db.Column(
        db.Integer, db.ForeignKey("listening_exercises.id"), nullable=False
    )
    question_text = db.Column(db.Text, nullable=False)
    explanation = db.Column(db.Text, nullable=True)

    options = db.relationship(
        "ListeningOption", backref="question", lazy=True,
        cascade="all, delete-orphan",
    )

    def to_dict(self, include_correct=False, shuffle_options=False):
        options = sorted(self.options, key=lambda x: x.id)
        # Xao tron khi luyen nghe (xem Question.to_dict): dap an dung
        # trong seed nam dau tien, khong xao thi chon toan dap an dau
        # la dung het. Admin (include_correct) giu thu tu goc.
        if shuffle_options and not include_correct:
            options = random.sample(options, len(options))
        data = {
            "id": self.id,
            "exercise_id": self.exercise_id,
            "question_text": self.question_text,
            "options": [
                o.to_dict(include_correct=include_correct) for o in options
            ],
        }
        if include_correct:
            data["explanation"] = self.explanation
        return data


class ListeningOption(db.Model):
    """1 phuong an tra loi. Moi cau hoi co dung 1 dap an dung."""

    __tablename__ = "listening_options"

    id = db.Column(db.Integer, primary_key=True)
    question_id = db.Column(
        db.Integer, db.ForeignKey("listening_questions.id"), nullable=False
    )
    option_text = db.Column(db.Text, nullable=False)
    is_correct = db.Column(db.Boolean, nullable=False, default=False)

    def to_dict(self, include_correct=False):
        data = {"id": self.id, "question_id": self.question_id, "option_text": self.option_text}
        if include_correct:
            data["is_correct"] = self.is_correct
        return data


class ListeningAttempt(db.Model):
    """1 luot luyen nghe cua 1 nguoi dung tren 1 bai nghe."""

    __tablename__ = "listening_attempts"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    exercise_id = db.Column(
        db.Integer, db.ForeignKey("listening_exercises.id"), nullable=False
    )
    score = db.Column(db.Numeric(5, 2), nullable=True)  # phan tram 0-100
    submitted_at = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    answers = db.relationship(
        "ListeningAnswer", backref="attempt", lazy=True, cascade="all, delete-orphan"
    )
    user = db.relationship("User", backref="listening_attempts", lazy=True)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "exercise_id": self.exercise_id,
            "exercise_title": self.exercise.title if self.exercise else None,
            "score": float(self.score) if self.score is not None else None,
            "submitted_at": self.submitted_at.isoformat() if self.submitted_at else None,
        }


class ListeningAnswer(db.Model):
    """1 cau tra loi trong 1 luot luyen nghe."""

    __tablename__ = "listening_answers"

    id = db.Column(db.Integer, primary_key=True)
    attempt_id = db.Column(
        db.Integer, db.ForeignKey("listening_attempts.id"), nullable=False
    )
    question_id = db.Column(
        db.Integer, db.ForeignKey("listening_questions.id"), nullable=False
    )
    selected_option_id = db.Column(
        db.Integer, db.ForeignKey("listening_options.id"), nullable=True
    )
    is_correct = db.Column(db.Boolean, nullable=False, default=False)

    question = db.relationship("ListeningQuestion", lazy=True)
    selected_option = db.relationship(
        "ListeningOption", lazy=True, foreign_keys=[selected_option_id]
    )

    def to_dict(self, include_correct=False):
        q = self.question
        correct_opt = None
        if q is not None:
            correct_opt = next((o for o in q.options if o.is_correct), None)
        data = {
            "id": self.id,
            "attempt_id": self.attempt_id,
            "question_id": self.question_id,
            "question_text": q.question_text if q else None,
            "selected_option_id": self.selected_option_id,
            "selected_option_text": self.selected_option.option_text if self.selected_option else None,
            "is_correct": self.is_correct,
        }
        if include_correct:
            data["correct_option_id"] = correct_opt.id if correct_opt else None
            data["correct_option_text"] = correct_opt.option_text if correct_opt else None
            data["explanation"] = q.explanation if q else None
            data["options"] = [o.to_dict() for o in sorted(q.options, key=lambda x: x.id)] if q else []
        return data


PROGRESS_STATUSES = ("NOT_STARTED", "IN_PROGRESS", "COMPLETED")


class LearningProgress(db.Model):
    """Tien do hoc cua 1 nguoi dung tren 1 bai hoc.
    Moi (user, lesson) chi co dung 1 dong (upsert o route, khong tao dong moi)."""

    __tablename__ = "learning_progress"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    lesson_id = db.Column(db.Integer, db.ForeignKey("lessons.id"), nullable=False)
    completion_percent = db.Column(db.Numeric(5, 2), nullable=False, default=0)
    status = db.Column(db.String(20), nullable=False, default="NOT_STARTED")
    completed_at = db.Column(db.DateTime, nullable=True)
    updated_at = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    __table_args__ = (
        db.UniqueConstraint("user_id", "lesson_id", name="uq_progress_user_lesson"),
    )

    user = db.relationship("User", backref="learning_progress", lazy=True)
    lesson = db.relationship("Lesson", backref="learning_progress", lazy=True)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "lesson_id": self.lesson_id,
            "lesson_title": self.lesson.title if self.lesson else None,
            "completion_percent": float(self.completion_percent)
            if self.completion_percent is not None else 0,
            "status": self.status,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class FavoriteWord(db.Model):
    """Tu vung yeu thich: moi (user, tu) chi co dung 1 dong."""

    __tablename__ = "favorite_words"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    vocabulary_id = db.Column(db.Integer, db.ForeignKey("vocabulary.id"), nullable=False)
    created_at = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    __table_args__ = (
        db.UniqueConstraint("user_id", "vocabulary_id", name="uq_favorite_user_word"),
    )

    user = db.relationship("User", backref="favorite_words", lazy=True)
    vocabulary = db.relationship("Vocabulary", backref="favorited_by", lazy=True)

    def to_dict(self):
        word = self.vocabulary
        return {
            "id": self.id,
            "user_id": self.user_id,
            "vocabulary_id": self.vocabulary_id,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "word": word.to_dict() if word else None,
        }


class StudyHistory(db.Model):
    """Lich su hoc: 1 dong moi lan hoc (khong upsert). lesson_id co the null
    (vd: on tap tu yeu thich, lam de thi khong gan bai cu the)."""

    __tablename__ = "study_history"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    lesson_id = db.Column(db.Integer, db.ForeignKey("lessons.id"), nullable=True)
    study_date = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )
    duration_seconds = db.Column(db.Integer, nullable=False, default=0)
    activity_type = db.Column(db.String(30), nullable=False, default="lesson_study")
    # lesson_view / lesson_study / lesson_complete / vocab_review /
    # vocabulary_review / exam / grammar / kanji

    user = db.relationship("User", backref="study_history", lazy=True)
    lesson = db.relationship("Lesson", backref="study_history", lazy=True)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "lesson_id": self.lesson_id,
            "lesson_title": self.lesson.title if self.lesson else None,
            "study_date": self.study_date.isoformat() if self.study_date else None,
            "duration_seconds": self.duration_seconds,
            "activity_type": self.activity_type,
        }
