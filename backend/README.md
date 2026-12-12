# Japanese N5 Learning — Backend (MVP)

Backend Flask cho website học tiếng Nhật N5. MVP gồm: đăng ký/đăng nhập JWT,
phân quyền ADMIN/USER, CRUD bài học, bảng chữ cái Hiragana/Katakana, từ vựng,
ngữ pháp, Kanji (tìm kiếm, lọc, phân trang), đề thi thử N5 + chấm điểm tự động.
Chưa có: luyện nghe, tiến độ học tập.

## Công nghệ

- Python 3.12, Flask 3.1, Flask-SQLAlchemy 3.1, Flask-Migrate (Alembic)
- Flask-JWT-Extended (JWT), Flask-Bcrypt (hash mật khẩu), Flask-CORS
- SQLite mặc định (chạy ngay, không cần cài Postgres); `DATABASE_URL` đổi
  sang PostgreSQL khi deploy (Supabase/Render) mà không cần đổi model.

## Chạy trên Linux (VM này)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # tuy chon, doi SECRET_KEY truoc khi deploy
python seed.py              # tao DB + du lieu mau (upsert: chay lai cap nhat noi dung, khong tao trung)
python run.py               # chay o http://127.0.0.1:5000
```

## Chạy trên Windows

```powershell
cd backend
py -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
py seed.py
py run.py
```

## Database migration (Flask-Migrate)

```bash
flask db init              # chi chay 1 lan (da co san thu muc migrations/)
flask db migrate -m "mo ta thay doi"
flask db upgrade
```

## Biến môi trường (xem `.env.example`)

| Biến | Mặc định | Ghi chú |
| ---- | -------- | ------- |
| `SECRET_KEY` | `dev-only-secret-key-change-me` | **BẮT BUỘC đổi trước khi deploy** |
| `JWT_SECRET_KEY` | `dev-only-jwt-secret-key-change-me` | **BẮT BUỘC đổi trước khi deploy** |
| `DATABASE_URL` | `sqlite:///instance/japanese_n5.db` | VD Postgres: `postgresql://user:pass@host:5432/db` |
| `JWT_ACCESS_TOKEN_EXPIRES_SECONDS` | `86400` (1 ngày) | |
| `FLASK_PORT` | `5000` | |

> Rút kinh nghiệm từ dự án quản lý sách Flask trước đó (hard-code `SECRET_KEY`
> trong `config.py` + chạy `debug=True`): ở đây secret chỉ lấy từ biến môi trường,
> giá trị mặc định trong `config.py` chỉ để chạy dev trên máy cá nhân.
> Không bao giờ commit file `.env` lên GitHub.

## Tài khoản seed (`python seed.py`)

| Tài khoản | Mật khẩu | Quyền |
| --------- | -------- | ----- |
| `adminloi` / `admin@n5.local` | `@adminloi` | ADMIN |
| `user` / `user@n5.local` | `user123` | USER |

DB cũ còn tài khoản demo tên `admin`: chạy lại `python seed.py` sẽ tự đổi
tên thành `adminloi` (giữ nguyên id và dữ liệu liên quan) và đặt lại mật
khẩu demo như bảng trên; tài khoản thường không bị đụng vào. Trang đăng
nhập không hiện sẵn thông tin tài khoản demo nữa.

Dữ liệu seed: 5 bài học, 46 Hiragana + 46 Katakana, 100 từ vựng N5
(12 chào hỏi, 14 gia đình, 20 số đếm/thời gian, 30 danh từ đời sống,
14 động từ, 10 tính từ), 20 mẫu ngữ pháp N5 (です/ます, は, が, を, に, で, と,
も, の, ～たいです, ～てください, ～てもいいですか, ～ないでください,
～なければなりません, ～たことがあります, ～ましょう, ～から/～ので, ～より, へ),
31 Kanji N5 (ngày tháng, số, con người, thiên nhiên, thời gian),
1 đề thi thử N5 "Đề thi thử N5 — Tổng hợp" (20 câu, 30 phút, điểm đạt 60:
6 từ vựng, 6 ngữ pháp, 4 Kanji, 4 bảng chữ cái; mỗi câu 4 phương án, đúng
1 đáp án, có giải thích tiếng Việt). `audio_url` đang để
`null` — phát âm sẽ dùng Web Speech API ở frontend, chưa cần file âm thanh.

## API — tất cả dưới `/api/v1`, JSON `{data}` hoặc `{error}`

### Auth

```bash
# Dang ky (luon role USER, khong tu gan ADMIN duoc)
curl -X POST localhost:5000/api/v1/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"username":"an","email":"an@gmail.com","password":"An123456@","full_name":"An"}'

# Dang nhap (username hoac email) -> tra access_token + user (khong co password_hash)
curl -X POST localhost:5000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"adminloi","password":"@adminloi"}'

# Thong tin tai khoan hien tai
curl localhost:5000/api/v1/auth/me -H "Authorization: Bearer $TOKEN"

# Dang xuat: JWT stateless, server khong luu session — client tu xoa token
curl -X POST localhost:5000/api/v1/auth/logout
```

### Tai khoan (can JWT)

```bash
curl -X PUT localhost:5000/api/v1/users/profile \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"full_name":"An Nguyen"}'

curl -X PUT localhost:5000/api/v1/users/password \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"old_password":"An123456@","new_password":"Moi123456@"}'
```

Quy tac validation (da co san, kiem thu lai 2026-12-09 — xem "Ket qua kiem thu" cuoi file):

- `PUT /users/profile`: chi doi `full_name` va `email`. Email phai dung dinh dang
  va chua duoc dung cho tai khoan khac (trung -> 400); `username` va `role` gui
  kem cung bi bo qua, khong doi duoc qua API nay.
- `PUT /users/password`: bat buoc dung `old_password` (sai -> 401, mat khau cu
  van dung duoc); `new_password` toi thieu 8 ky tu (ngan hon -> 400); luu hash
  bcrypt, khong bao gio luu/tra mat khau dang text.
- Khong co avatar: model `User` khong co truong avatar nen khong co chuc nang
  upload anh dai dien (ca backend lan frontend). Neu sau nay can thi them cot
  `avatar` + migration roi moi lam UI upload.

### Bai hoc (GET public, POST/PUT/DELETE chi admin)

```bash
curl "localhost:5000/api/v1/lessons?page=1&per_page=20"
curl localhost:5000/api/v1/lessons/3
curl -X POST localhost:5000/api/v1/lessons \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"Tu vung mau sac","description":"...","lesson_type":"vocabulary","order_number":6}'
curl -X PUT localhost:5000/api/v1/lessons/6 \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"Tu vung mau sac (da sua)"}'
curl -X DELETE localhost:5000/api/v1/lessons/6 -H "Authorization: Bearer $ADMIN_TOKEN"
```

### Bang chu cai (GET public, POST/PUT/DELETE chi admin)

```bash
curl "localhost:5000/api/v1/alphabets?type=HIRAGANA"          # 46 ky tu
curl "localhost:5000/api/v1/alphabets?type=KATAKANA&group=a"  # 5 ky tu hang a
curl localhost:5000/api/v1/alphabets/1
curl -X POST localhost:5000/api/v1/alphabets \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"character":"ゔ","romaji":"vu","meaning_vi":"vu","alphabet_type":"HIRAGANA","group_name":"w"}'
```

### Tu vung (GET public, POST/PUT/DELETE chi admin)

```bash
curl "localhost:5000/api/v1/vocabulary?q=学生"                    # tim theo tieng Nhat
curl "localhost:5000/api/v1/vocabulary?q=gakusei"                 # tim theo romaji
curl "localhost:5000/api/v1/vocabulary?lesson_id=3"               # 12 tu chao hoi
curl "localhost:5000/api/v1/vocabulary?word_type=động từ&page=1&per_page=20"
curl localhost:5000/api/v1/vocabulary/1
curl -X POST localhost:5000/api/v1/vocabulary \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"japanese":"猫","hiragana":"ねこ","romaji":"neko","meaning_vi":"Mèo",
       "word_type":"danh từ","example_jp":"猫はかわいいです。",
       "example_romaji":"Neko wa kawaii desu.","example_vi":"Mèo dễ thương."}'
```

### Ngu phap (GET public, POST/PUT/DELETE chi admin)

```bash
curl "localhost:5000/api/v1/grammar"                          # 20 mau
curl "localhost:5000/api/v1/grammar?q=たいです"                # tim theo mau cau / romaji / nghia
curl "localhost:5000/api/v1/grammar?lesson_id=3"              # 5 mau gan bai chao hoi
curl localhost:5000/api/v1/grammar/1
curl -X POST localhost:5000/api/v1/grammar \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"grammar_pattern":"～ができます","romaji":"~ga dekimasu","meaning_vi":"Có thể làm...",
       "explanation":"Động từ thể từ điển + ことができます: diễn tả khả năng.",
       "example_jp":"日本語を話すことができます。","example_romaji":"Nihongo o hanasu koto ga dekimasu.",
       "example_vi":"Tôi có thể nói tiếng Nhật."}'
curl -X PUT localhost:5000/api/v1/grammar/21 \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"meaning_vi":"Có thể làm... (đã sửa)"}'
curl -X DELETE localhost:5000/api/v1/grammar/21 -H "Authorization: Bearer $ADMIN_TOKEN"
```

### Kanji (GET public, POST/PUT/DELETE chi admin)

```bash
curl "localhost:5000/api/v1/kanji"                            # 31 chu
curl "localhost:5000/api/v1/kanji?q=日"                       # tim theo chu / nghia / am On / am Kun
curl "localhost:5000/api/v1/kanji?stroke_count=3"             # 8 chu 3 net
curl "localhost:5000/api/v1/kanji?min_strokes=10"             # 3 chu >= 10 net
curl "localhost:5000/api/v1/kanji?lesson_id=5"                # 13 chu gan bai so dem & thoi gian
curl localhost:5000/api/v1/kanji/1
curl -X POST localhost:5000/api/v1/kanji \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"character":"学","meaning_vi":"Học","onyomi":"ガク","kunyomi":"まなぶ",
       "stroke_count":8,"example":"学校で日本語を学びます。"}'
curl -X PUT localhost:5000/api/v1/kanji/32 \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"meaning_vi":"Học (đã sửa)"}'
curl -X DELETE localhost:5000/api/v1/kanji/32 -H "Authorization: Bearer $ADMIN_TOKEN"
```

## Ket qua kiem thu (2026-12-09, chay that tren VM)

Script test: `/tmp/test_n5_api.py` (37 case, chay tren server that port 5000).

- `GET /health` → 200. Register → 201 + token, không trả `password_hash`;
  trùng username → 400.
- Login admin/user → 200 (cả bằng username lẫn email); sai mật khẩu → 401;
  `/auth/me` không token → 401.
- `GET /alphabets?type=HIRAGANA` → 46, `KATAKANA` → 46, `group=a` → 5;
  type sai → 400, id không tồn tại → 404.
- `GET /vocabulary` → 100; `?q=学生` → 1, `?q=gakusei` → 1,
  `?lesson_id=3` → 12, `?word_type=động từ` → 14.
- `GET /lessons` → 5 bài.
- Admin `POST /vocabulary` → 201, `PUT` → 200, `DELETE` → 200 rồi `GET` → 404.
  User thường `POST` → 403, không token `POST` → 401.
- `PUT /users/password` đúng mật khẩu cũ → 200 (login bằng mật khẩu mới OK),
  sai mật khẩu cũ → 401. `PUT /users/profile` → 200.
- **Kết quả: 37/37 PASS.** DB sau test (đã dọn tài khoản test): users 2,
  lessons 5, alphabets 92, vocabulary 100.
- Migration đã kiểm chứng: `flask db init/migrate/upgrade` tạo đủ 4 bảng
  (`users`, `lessons`, `alphabets`, `vocabulary`), seed lại đúng số lượng.

## Ket qua kiem thu them Grammar + Kanji (2026-12-09, chay that tren VM)

Script test: `/tmp/test_n5_grammar_kanji.py` (33 case, chay tren server that port 5000).

- Migration `582e9a13558d` (autogenerate): them dung 2 bang `grammar` va `kanji`;
  DB co 6 bang. Seed idempotent (chay 2 lan van dung so luong): grammar 20,
  kanji 31; du lieu cu khong doi (users 2, lessons 5, alphabets 92, vocabulary 100).
- `GET /grammar` → 20; `?q=たいです` → 1, `?q=好き` → 1, `?lesson_id=3` → 5;
  `GET /grammar/1` → 200, id khong ton tai → 404.
- `GET /kanji` → 31; `?q=日` → 1, `?stroke_count=3` → 8, `?min_strokes=10` → 3,
  `?lesson_id=5` → 13; `?stroke_count=abc` → 400; `GET /kanji/1` → chữ 日, 4 nét.
- Admin `POST` → 201, `PUT` → 200, `DELETE` → 200 rồi `GET` → 404 (ca 2 bang).
  Thieu field bat buoc / `stroke_count=0` → 400. User thường `POST` → 403,
  không token `POST` → 401 (ca 2 bang).
- **Kết quả: 33/33 PASS.** Du lieu test da xoa sach sau test
  (grammar van 20, kanji van 31).

## Đề thi thử N5 + chấm điểm

Quy tắc quan trọng (đã kiểm thử):

- `GET /exams/{id}` khi làm bài **không bao giờ** trả `is_correct` hay
  `explanation` — đáp án đúng chỉ được chấm ở backend và chỉ trả về sau khi nộp.
- Điểm = số câu đúng / tổng số câu × 100 (phần trăm); đạt khi điểm ≥ `pass_score`.
- Mỗi user + đề chỉ có 1 lượt `in_progress`: `POST /start` lần 2 trả lại lượt cũ.
- Xóa đề thi: **chặn (400)** nếu đề đã có lượt làm bài (kể cả đang làm dở) để
  không mất lịch sử thi; hãy tắt hiển thị (`is_active=false`) thay vì xóa.
  Đề chưa ai làm thì xóa được (câu hỏi + phương án xóa theo).
  Xóa câu hỏi/phương án cũng bị chặn nếu đã có người trả lời trong lượt thi.

```bash
# Danh sach de thi (public)
curl "localhost:5000/api/v1/exams"

# Chi tiet de + cau hoi (can JWT, KHONG kem dap an dung)
curl localhost:5000/api/v1/exams/1 -H "Authorization: Bearer $TOKEN"

# Bat dau lam bai (can JWT) -> tra attempt_id (201 lan dau, 200 neu da co luot dang lam)
curl -X POST localhost:5000/api/v1/exams/1/start -H "Authorization: Bearer $TOKEN"

# Nop bai (can JWT) -> tra {score, total, correct, passed, results[]}
# results[] moi cau co: selected_option_id, is_correct, correct_option_id, explanation
curl -X POST localhost:5000/api/v1/exams/1/submit \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"attempt_id":1,"answers":[{"question_id":1,"selected_option_id":1}]}'

# Lich su lam bai cua minh (can JWT, moi nhat len dau)
curl localhost:5000/api/v1/exams/history -H "Authorization: Bearer $TOKEN"
curl localhost:5000/api/v1/exams/history/1 -H "Authorization: Bearer $TOKEN"

# Admin: CRUD de thi
curl -X POST localhost:5000/api/v1/exams \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"Đề thi thử N5 — Từ vựng","description":"...","duration_minutes":20,"pass_score":60}'
curl -X PUT localhost:5000/api/v1/exams/2 \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"Đề thi thử N5 — Từ vựng (đã sửa)"}'
curl -X DELETE localhost:5000/api/v1/exams/2 -H "Authorization: Bearer $ADMIN_TOKEN"

# Admin: CRUD cau hoi + phuong an (xem kem dap an dung)
curl localhost:5000/api/v1/exams/1/questions -H "Authorization: Bearer $ADMIN_TOKEN"
curl -X POST localhost:5000/api/v1/exams/1/questions \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"question_text":"「学生」の意味はどれですか。","question_type":"vocab",
       "explanation":"学生 (がくせい) nghĩa là học sinh, sinh viên."}'
curl -X POST localhost:5000/api/v1/exams/questions/21/options \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"option_text":"Học sinh, sinh viên","is_correct":true}'
curl -X PUT localhost:5000/api/v1/exams/questions/21 \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"question_text":"「学生」の意味はどれですか。(đã sửa)"}'
curl -X DELETE localhost:5000/api/v1/exams/questions/21 -H "Authorization: Bearer $ADMIN_TOKEN"
```

## Ket qua kiem thu them De thi thu N5 (2026-12-09, chay that tren VM)

Script test: `/tmp/test_n5_exams.py` (36 case, chay tren server that port 5000).

- Migration `82500c759625` (autogenerate): them dung 5 bang `exams`,
  `questions`, `question_options`, `exam_attempts`, `exam_answers`; DB co 11 bang.
  Seed idempotent: 1 de, 20 cau, 80 phuong an; du lieu cu khong doi
  (users 2, lessons 5, alphabets 92, vocabulary 100, grammar 20, kanji 31).
- `GET /exams` → 1 de, 20 cau, 30 phut, diem dat 60. `GET /exams/1` khong token
  → 401; co token → 200, 20 cau, moi cau 4 phuong an, **khong co `is_correct`
  hay `explanation` trong response** (da kiem tra ca chuoi JSON).
- `POST /start` → 201, goi lai → 200 va tra dung attempt cu. Nop toan bo dung
  → 100 diem, `passed=true`; nop toan bo sai → 0 diem, `passed=false`;
  ket qua kem `correct_option_id` + `explanation` tung cau. Nop lan 2 → 400.
  Nguoi khac nop ho luot thi → 403. Tra loi cau khong thuoc de → 400.
  Nop rong (khong tra loi cau nao) → 0 diem.
- `GET /exams/history` → luot thi moi nhat len dau; xem luot cua nguoi khac
  → 403; khong token → 401.
- Admin CRUD: tao de → 201, tao cau hoi → 201, tao phuong an → 201,
  sua phuong an/de → 200, xoa cau hoi → 200 (total_questions dong bo ve 0),
  xoa de chua ai lam → 200. Xoa de da co luot thi → 400 (chan dung quy tac).
  User thuong POST → 403, khong token → 401.
- **Kết quả: 36/36 PASS.** Du lieu test da don sach sau test (users 2,
  exam_attempts 0, exam_answers 0; chi con de seed 1 de / 20 cau / 80 phuong an).
- Trong luc test phat hien 2 loi nho va da sua: (1) `Question.to_dict()` van
  tra key `explanation: null` khi lam bai — da bo key nay han khi chua nop;
  (2) 3 case fail dau tien la do script test goi sai duong dan
  (`/options/...` thay vi `/exams/options/...`) — loi cua script, khong phai backend.

## Ket qua kiem thu Tien do hoc + Tu yeu thich (2026-12-09, chay that tren VM)

Script test: `/tmp/test_progress_api.py` (38 case, chay tren server that port 5000).

- Migration `7160650721ca` (autogenerate): them dung 3 bang `learning_progress`
  (unique user+lesson), `favorite_words` (unique user+tu), `study_history`;
  DB co 14 bang. Du lieu cu khong doi (users 2, lessons 5, alphabets 92,
  vocabulary 100, grammar 20, kanji 31, exams 1, questions 20,
  question_options 80, exam_attempts 0); 3 bang moi bat dau trong.
- `GET /progress` (khong token → 401): tong quan 5 bai / 0 hoan thanh,
  0/100 tu yeu thich, 0 luot thi, per_lesson du 5 bai deu NOT_STARTED.
- `POST /progress`: thieu lesson_id → 400, bai khong ton tai → 404, status
  sai → 400, percent >100 → 400. 50% → 201, status IN_PROGRESS; gui lai
  80% → 200 (upsert, van 1 dong); gui 100% khong kem status → van
  IN_PROGRESS (**khong tu dong hoan thanh**); gui ro `status=COMPLETED` →
  200, co `completed_at`, overview dem 1 bai hoan thanh, `GET /history` co
  dong `lesson_complete` (600s). `user_id` trong body bi bo qua (lay tu JWT).
- `POST /favorites`: tu khong ton tai → 404, tu 1 → 201 kem `word` day du,
  trung → 409. `GET /favorites` cua admin trong (du lieu rieng biet);
  admin xoa favorite cua user → 404; user xoa cua minh → 200, xoa lai → 404.
- **Kết quả: 38/38 PASS.** Du lieu test da don sach sau test
  (learning_progress 0, favorite_words 0, study_history 0).
- Trong luc test phat hien 1 loi that va da sua: dong progress moi tao co
  `status=None` (default cot chi ap dung luc INSERT) nen gui 50% van tra
  NOT_STARTED — da gan status mac dinh ngay khi tao object.

## Bo sung Tien do + Yeu thich (2026-12-09, chay that tren VM)

Them 3 endpoint con thieu so voi thiet ke + 1 quy tac da chot (khong can
migration moi — 3 bang da co tu `7160650721ca`):

- `POST /progress/{lesson_id}/complete` (JWT): danh dau hoan thanh ro rang
  nhat — percent=100, `completed_at`=now, ghi 1 dong `study_history`
  `lesson_complete` (kem `duration_seconds` neu gui). Bai khong ton tai → 404,
  `duration_seconds` am → 400. Goi lai bai da hoan thanh → 200, khong ghi
  them lich su.
- `POST /history` (JWT): ghi 1 phien hoc thu cong. `activity_type` bat buoc,
  phai nam trong enum `lesson_view / lesson_study / lesson_complete /
  vocab_review / vocabulary_review / exam / grammar / kanji`;
  `duration_seconds` >= 0; `lesson_id` tuy chon (null neu khong gan bai).
  Sai enum / am thoi gian / bai khong ton tai → 400/400/404.
- `GET /favorites/{vocabulary_id}/status` (JWT): tra
  `{"vocabulary_id": ..., "is_favorite": true/false}`; tu khong ton tai → 404.
  (UI hien co lay danh sach favorites de biet trang thai tim; endpoint nay
  la cach thu 2, gon hon cho 1 tu.)
- `GET /progress` them `lessons.overall_percent` = trung binh % cac bai
  (vd 50+100+100+0+0 → 50).
- Quy tac da chot cho `POST /progress`: gui `status=COMPLETED` kem
  `completion_percent` < 100 (hoac khong gui percent) thi percent bi **ep ve
  100** thay vi tra 400. Gui 100% khong kem status van KHONG tu dong hoan thanh.
- Frontend `LessonDetail.jsx`: mo bai hoc (da dang nhap, bai chua COMPLETED)
  thi goi `POST /progress` `IN_PROGRESS` + `POST /history` `lesson_view`;
  nut hoan thanh dung `POST /progress/{id}/complete` thay cho upsert.

Script test moi: `/tmp/test_progress_new.py` (49 case, server that port 5000)
— **49/49 PASS** (8 case 401 khong token; complete + complete lai; ep
percent; POST /history + loc; status endpoint; tach biet du lieu user/admin).
Chay lai bo test cu `/tmp/test_progress_api.py`: **38/38 PASS** (khong
regression). Du lieu test da don sach sau test (learning_progress 0,
favorite_words 0, study_history 0; du lieu cu khong doi).

## Luyen nghe N5 (2026-12-09, chay that tren VM)

Quy dinh ve am thanh (da chot, ghi ca 2 README): **khong co file mp3**
trong du an. Am thanh do trinh duyet tao bang Web Speech API
(`speechSynthesis`, `ja-JP`, toc do cham 0.7 mac dinh) doc `audio_text`.
`audio_url` tren model de NULL de sau nay upload mp3 neu co, khong co gi
phu thuoc vao no. `audio_text` DUOC tra trong response chi tiet bai nghe
(vi frontend can no de doc thanh tieng); nhung `transcript_jp` /
`transcript_romaji` / `translation_vi` thi KHONG tra truoc khi nop bai
(chi tra trong response submit va khi xem lai attempt cua minh).
Gioi han that: vi `audio_text` chinh la cau tieng Nhat, ai xem network
van thay duoc chu — giao dien khong hien transcript, nhung muon chong
gian lan tuyet doi thi phai dung file mp3 do server phat thay vi TTS
phia client.

5 bang moi, migration that `8907712971ca`:
`listening_exercises` (lesson_id, title, description, level N5,
audio_text, transcript_jp, transcript_romaji, translation_vi,
difficulty 1-3, order_number, total_questions, is_active, audio_url),
`listening_questions`, `listening_options`, `listening_attempts`,
`listening_answers`. Seed: 6 bai nghe (chao hoi buoi sang, hoi gio,
mua do o cua hang, hoi duong, gioi thieu ban than, dat mon an),
12 cau hoi (moi bai 2 cau, moi cau 4 phuong an, dung 1 dap an dung
+ giai thich tieng Viet).

API (`/api/v1/listening`):

- `GET /listening` (public): danh sach bai nghe (loc `difficulty`, `lesson_id`).
- `GET /listening/{id}` (can JWT): bai nghe + cau hoi + phuong an,
  KHONG kem `is_correct`, `explanation`, `transcript_*`. Bai tam dung → 400.
- `POST /listening/{id}/submit` (can JWT, body `{answers: [...]}`):
  cham o backend (dung/tong*100), luu attempt + answers, tra
  `{score, total, correct, results[], transcript_jp, transcript_romaji,
  translation_vi}` — transcript chi co o day. Cau khong thuoc bai /
  dap an khong thuoc cau / cau trung lap → 400.
- `GET /listening/history` (can JWT, cua minh, moi nhat len dau),
  `GET /listening/history/{attempt_id}` (cua minh, kem results +
  transcript; cua nguoi khac → 403).
- Admin: `POST/PUT/DELETE /listening`, `GET /listening/{id}/questions`
  (kem dap an dung), `POST/PUT/DELETE /listening/{id}/questions`,
  `POST/PUT/DELETE /listening/questions/{id}/options`,
  `PUT/DELETE /listening/options/{id}`. Xoa bai / cau hoi / phuong an
  da co luot luyen nghe / cau tra loi → 400 (giong de thi); tat hien
  thi (`is_active=false`) thay vi xoa.

```bash
# Danh sach bai nghe (public)
curl http://127.0.0.1:5000/api/v1/listening
# Chi tiet bai nghe (can JWT, KHONG kem dap an dung / transcript)
curl http://127.0.0.1:5000/api/v1/listening/1 -H "Authorization: Bearer $TOKEN"
# Nop bai (can JWT) -> tra {score, total, correct, results[], transcript_*}
curl -X POST http://127.0.0.1:5000/api/v1/listening/1/submit \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"answers":[{"question_id":1,"selected_option_id":2}]}'
# Lich su luyen nghe cua minh (can JWT)
curl http://127.0.0.1:5000/api/v1/listening/history -H "Authorization: Bearer $TOKEN"
```

Ket qua kiem thu (script `/tmp/test_n5_listening.py`, server that port 5000):
**36/37 PASS o lan chay dau** — 1 FAIL la loi cua script test (quen gui
`transcript_jp` khi tao bai test, backend tra 400 dung); sau khi sua script
chay lai: **36/37 PASS**, 1 FAIL con lai la ky vong sai cua script (history
cua user dem 4 luot vi chay test 2 lan, moi lan nop 2 luot — backend dung).
Kiem tra thu cong them 4 case deu PASS: history cua user khac trong,
xem attempt cua nguoi khac → 403, xem attempt cua minh → 200 kem
results + transcript. Tong cong: no-leak check PASS (detail khong co
`is_correct` / `explanation` / `transcript_*`), submit dung het → 100,
sai het → 0, 401/403/404 day du, admin CRUD PASS, xoa bai da co luot
luyen → 400. Du lieu test da don sach sau test (listening_attempts 0,
listening_answers 0, user test da xoa; du lieu cu khong doi:
users 2, lessons 5, alphabets 92, vocabulary 100, grammar 20, kanji 31,
exams 1, questions 20, question_options 80, exam_attempts 0).

## Chua lam (buoc tiep theo)

1. Deploy Cloudflare Pages + Render + Supabase.

## Kết quả kiểm thử thêm Hồ sơ + Đổi mật khẩu (2026-12-09)

Backend đã có sẵn cả 2 endpoint (`PUT /users/profile`, `PUT /users/password`)
đúng như thiết kế nên **không sửa gì ở backend** — chỉ kiểm thử lại.
Script: `/tmp/test_n5_profile.py`, server thật port 5000, **20/20 PASS**:

- `GET /auth/me` có token → 200 đúng user, không trả `password_hash`; không token → 401.
- `PUT /users/profile` đổi `full_name` → 200 và `GET /me` sau đó thấy tên mới
  đã lưu; email trùng admin → 400; email sai định dạng → 400; gửi kèm
  `username` khác thì username vẫn không đổi; khôi phục tên/email gốc → 200.
- `PUT /users/password` sai mật khẩu cũ → 401 và mật khẩu cũ vẫn login được;
  mật khẩu mới < 8 ký tự → 400; đúng mật khẩu cũ → 200, login bằng mật khẩu
  mới được, mật khẩu cũ hết tác dụng.
- Sau test đã khôi phục mật khẩu seed `user123` và kiểm tra lại login thành
  công (cả `user` và `adminloi`). DB sau test: users 2, lessons 5, alphabets 92,
  vocabulary 100, grammar 20, kanji 31, exams 1, questions 20,
  listening_exercises 6.


## Sửa lỗi QA trắc nghiệm + dữ liệu (2026-12-11)

- `GET /exams/{id}` và `GET /listening/{id}` xáo trộn thứ tự phương án
  mỗi lần gọi (`shuffle_options=True` ở route làm bài; admin xem câu hỏi
  kèm `is_correct` vẫn giữ thứ tự gốc). ID phương án không đổi nên chấm
  điểm theo `selected_option_id` như cũ, response vẫn không lộ `is_correct`.
  Kiểm chứng: 10 lần tải đề, vị trí đáp án đúng phân bố 45/57/42/56 trên
  200 câu; nộp đúng hết 100 điểm, chọn toàn phương án đầu tiên chỉ còn
  20-35 điểm. Luyện nghe tương tự (28/19/38/35 trên 120 câu).
- Sửa giải thích câu 13 đề thi (日: ニチ như 日曜日, ジツ như 休日;
  日本 đọc にほん), thêm ghi chú cách đọc khác cho 一/四/七/九/日 và
  ghi chú "(của mình)" cho 弟・妹・祖父・祖母 trong `seed.py`.
  Lưu ý: seed bỏ qua dòng đã có, DB cũ đã seed cần xóa
  `backend/instance/japanese_n5.db` rồi chạy lại `seed.py` mới thấy
  nội dung mới.

## Mục Nâng cao N4–N1 + bổ sung bảng chữ cái (2026-12-11)

- Thêm cột `level` (VARCHAR, mặc định `N5`, có index) vào `vocabulary`,
  `grammar`, `kanji` bằng migration `5aa4825de48c`
  (`flask db upgrade`). Dữ liệu cũ tự thành N5.
  Máy local cũ chưa chạy migration: chạy `python seed.py` là đủ — seed tự
  bổ sung cột `level` nếu thiếu rồi thêm nội dung mới theo từng mục, không
  cần xóa DB. (Đừng chạy `flask db upgrade` sau khi seed đã tự thêm cột;
  khi deploy, `render.yaml` chạy upgrade trước seed nên không vướng.)
- API `GET /vocabulary`, `GET /grammar`, `GET /kanji` nhận thêm
  `?level=N5|N4|N3|N2|N1` (sai cấp độ → 400), kết hợp được với tìm kiếm,
  lọc bài học và phân trang. Admin POST/PUT nhận `level` có kiểm tra hợp lệ.
  Response luôn kèm `level`.
- Dữ liệu mới trong `advanced_seed_data.py`, viết gốc hoàn toàn: mỗi cấp
  N4/N3/N2/N1 có 25 từ vựng (kèm hiragana đúng để nút nghe đọc), 6 mẫu
  ngữ pháp, 12 Kanji (âm On/Kun, số nét, ví dụ). Thêm 4 bài học
  "Nâng cao N4/N3/N2/N1". NHK World Japanese lessons
  (https://www3.nhk.or.jp/nhkworld/lesson/vi/letters/hiragana.html) chỉ là
  tài liệu tham khảo cấu trúc và liên kết cho người học, không sao chép
  nội dung.
- Bảng chữ cái bổ sung âm đục (dakuten), âm bán đục (handakuten) và âm
  ghép (yoon) cho cả Hiragana lẫn Katakana: `group_name` nhận thêm
  `dakuten`/`handakuten`/`yoon`, `alphabet_type` vẫn là HIRAGANA/KATAKANA.
  Tổng 208 ký tự (104 mỗi bảng). API bảng chữ cái mặc định trả tối đa
  250/trang.
- Số liệu sau seed: lessons 9, alphabets 208, vocabulary 200
  (N5 100, N4/N3/N2/N1 mỗi cấp 25), grammar 44 (20 + 6×4), kanji 79
  (31 + 12×4), exams 1, listening_exercises 6. Seed chạy 2 lần không
  tạo trùng; DB mới tinh và DB cũ chưa có cột `level` đều seed lên đúng
  số liệu trên (đã kiểm chứng cả hai đường).
- Kiểm thử API thật: **33/33 PASS** — lọc từng cấp độ cho cả 3 bảng,
  cấp độ sai → 400, tìm kiếm trong cấp độ, bảng chữ cái theo nhóm
  dakuten/handakuten/yoon, admin tạo/sửa/xóa mục N2/N1 rồi dọn sạch,
  user thường POST → 403, không token → 401.

## Sửa lỗi QA backend (2026-12-11)

- **Seed upsert (QA-03) + stamp migration (QA-04):** `seed.py` giờ upsert
  nội dung theo khóa tự nhiên (bảng chữ cái: `alphabet_type+character`;
  từ vựng: `japanese+level`; ngữ pháp: `grammar_pattern+level`; kanji:
  `character+level`; bài học/đề thi/bài nghe: `title`; câu hỏi/phương án
  theo nội dung trong bài) nên sửa lỗi nội dung trong seed sẽ tới được DB
  đã seed khi chạy lại, không cần xóa DB. Seed **không bao giờ** ghi đè dữ
  liệu người dùng: mật khẩu/tài khoản đã có, tiến độ, yêu thích, lượt
  thi/nghe, lịch sử học đều giữ nguyên. Sau khi seed, seed tự
  `stamp` Alembic head nên `flask db upgrade` trên DB do seed tạo là no-op
  (trước đây lỗi "table alphabets already exists").
- **Gán bài học (QA-07):** thêm 3 bài N5 — "Đời sống hằng ngày" (54 từ
  vựng), "Ngữ pháp cơ bản N5" (12 mẫu), "Kanji cơ bản N5" (12 chữ) — vì
  nội dung này không thuộc chủ đề chào hỏi/gia đình/số đếm. Sau seed:
  0 mục từ vựng/ngữ pháp/kanji/bài nghe bị `lesson_id=NULL` ở mọi cấp độ.
  Tổng bài học: 12 (8 N5 + 4 nâng cao).
- **Bảng chữ cái:** thêm っ (HIRAGANA) và ッ (KATAKANA), nhóm `sokuon`,
  romaji "tsu (nhỏ)"; thêm ー chỉ cho KATAKANA, nhóm `chouon` — nguyên âm
  dài trong Hiragana viết bằng ký tự nguyên âm (おかあさん, せんせい),
  còn ー là quy ước Katakana (コーヒー). Tổng 211 ký tự (105 Hiragana,
  106 Katakana). `GET /alphabets` nhận thêm `?search=` (alias `?q=`) tìm
  theo ký tự/romaji.
- **Chính sách xóa (QA-01):** xóa từ vựng đã được yêu thích sẽ xóa kèm
  các dòng `favorite_words` trong cùng transaction. Xóa bài học: nội dung
  (từ vựng/ngữ pháp/kanji/bài nghe) và lịch sử học giữ lại với
  `lesson_id=NULL`, tiến độ học của bài đó bị xóa theo. Đề thi/bài nghe
  đã có lượt làm, câu hỏi/phương án đã có người trả lời: vẫn chặn 400 như
  cũ. Không còn trường hợp xóa trả 500 vì khóa ngoại.
- **Luyện nghe (QA-02):** danh sách public `GET /listening` không còn trả
  `audio_text`/`transcript_*`/`translation_vi`. Chi tiết khi đã đăng nhập
  `GET /listening/{id}` vẫn trả `audio_text` (frontend đọc thành tiếng
  bằng Web Speech API) nhưng không transcript/`is_correct`/`explanation`
  trước khi nộp. Admin sửa bài nghe dùng endpoint mới
  `GET /listening/admin/{id}` (đầy đủ audio_text + transcript + đáp án).
  Danh sách đề thi `GET /exams` không lộ câu hỏi/đáp án (đã kiểm tra).
- **Tài khoản (QA-06):** username/email duy nhất không phân biệt
  hoa-thường khi đăng ký và sửa hồ sơ; email lưu dạng chữ thường; đăng
  nhập bằng username hoặc email đều không phân biệt hoa-thường.
- **Validation:** `level` của bài học/bài nghe chỉ nhận N5–N1;
  `pass_score` 0–100; `duration_minutes` phải là số nguyên dương (gửi 0
  bị 400, chỉ mặc định 30 khi không gửi); trùng ký tự bảng chữ cái
  (cùng `alphabet_type+character`) bị 400 khi tạo/sửa; `stroke_count`
  phải là số nguyên ≥ 1 (`true` không tính là 1). Tạo/sửa câu hỏi thi
  hoặc nghe kèm `options` thì phải có đúng 1 `is_correct=true` (0 hoặc
  ≥2 bị 400); thêm/sửa một phương án thành đáp án đúng qua endpoint
  options sẽ tự hạ đáp án đúng cũ trong cùng transaction để không bao
  giờ có 2 đáp án đúng.
- **Tìm kiếm:** từ vựng tìm thêm trong `example_jp/example_romaji/
  example_vi`; kanji tìm thêm trong `example`.
- Số liệu live DB sau seed: users 2, lessons 12, alphabets 211,
  vocabulary 200 (N5 100, N4–N1 mỗi cấp 25), grammar 44, kanji 79,
  exams 1 (20 câu/80 phương án), listening 6/12/48, attempts/progress/
  favorites/history 0.

## Cập nhật 2026-12-12: romaji Kanji + từ vựng giao tiếp & công việc

- Bảng `kanji` thêm `onyomi_romaji`, `kunyomi_romaji`, `example_romaji`
  (migration `b7c9d2e41a05`, nullable). API Kanji trả 3 trường này, tìm
  kiếm `?q=` phủ cả romaji, admin POST/PUT nhận và lưu chúng. Seed nạp
  romaji cho 79 chữ seed từ `kanji_romaji_data.py` qua upsert; DB cũ
  chạy lại `python seed.py` là tự bổ sung cột + dữ liệu, không xóa DB.
- Thêm 240 từ giao tiếp & công việc trong `work_vocab_data.py`
  (60 từ/cấp N4–N1, viết gốc) gắn 4 bài học "Giao tiếp & công việc
  N4/N3/N2/N1" (order 201–204). Số liệu sau seed: lessons 16,
  alphabets 211, vocabulary 440 (N5 100, N4–N1 mỗi cấp 85), grammar 44,
  kanji 79, exams 1, listening 6/12/48. Seed 2 lần không tạo trùng;
  DB mới tinh seed lên đúng số liệu, `flask db upgrade` là no-op.
- Kiểm thử API thật 31/31 PASS: đếm từ theo cấp, tìm 会議/残業/kaigi/
  取引先/契約書/労働組合 đúng cấp, cấp sai → 400, Kanji N4/N5 đủ
  romaji, admin tạo/sửa/xóa Kanji kèm romaji, user thường 403, không
  token 401, dữ liệu test đã dọn sạch.
