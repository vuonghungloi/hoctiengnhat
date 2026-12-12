# Japanese N5 Learning — Website học tiếng Nhật N5 và mục Nâng cao N4–N1

Website full-stack giúp người mới bắt đầu học tiếng Nhật N5: bảng chữ cái
Hiragana/Katakana, từ vựng, ngữ pháp, Kanji, bài tập và thi thử N5 có chấm điểm.
Mục **Nâng cao** (`/advanced`) học tiếp JLPT N4, N3, N2 và N1: mỗi cấp có
85 từ vựng (25 từ chung + 60 từ giao tiếp & công việc), 6 mẫu ngữ pháp và
12 Kanji (kèm romaji âm On/Kun + ví dụ), tìm kiếm và nút nghe phát âm.

## Cấu trúc

```
japanese-n5/
├── backend/          # Flask + SQLAlchemy + JWT (MVP đã xong, xem backend/README.md)
│   ├── app/          # app factory, models, routes, utils
│   ├── migrations/   # Flask-Migrate / Alembic
│   ├── seed.py       # du lieu mau N5 + Nang cao N4-N1 (xem backend/README.md)
│   ├── advanced_seed_data.py  # du lieu N4-N1 viet goc
│   ├── work_vocab_data.py     # 240 tu giao tiep & cong viec N4-N1
│   ├── kanji_romaji_data.py   # romaji am On/Kun + vi du cho 79 Kanji
│   └── run.py        # chay dev o http://127.0.0.1:5000
└── frontend/         # React 19 + Vite 8 + Tailwind 4 (MVP đã xong, xem frontend/README.md)
```

## Stack

| Thành phần | Lựa chọn |
| ---------- | -------- |
| Frontend | React 19 + Vite 8 + Tailwind CSS 4 + React Router 7 (đã xong MVP) |
| Backend | Python Flask 3.1 + SQLAlchemy + Flask-Migrate + JWT + Bcrypt |
| Database | SQLite (dev) / PostgreSQL qua `DATABASE_URL` (deploy Supabase) |
| Deploy | Cloudflare Pages (frontend) + Render (backend) + Supabase (DB) |

## Chạy backend MVP

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate   # Windows: py -m venv .venv; .venv\Scripts\activate
pip install -r requirements.txt
python seed.py
python run.py
```

Tài khoản demo: `adminloi` / `@adminloi` (ADMIN), `user` / `user123` (USER). Trang đăng nhập không còn hiện sẵn thông tin này.
Chi tiết API, curl mẫu và kết quả kiểm thử: xem [backend/README.md](backend/README.md).

## Chạy frontend MVP

```bash
cd frontend
npm install
cp .env.example .env   # VITE_API_URL=http://127.0.0.1:5000/api/v1
npm run dev            # http://127.0.0.1:5173 (backend phải đang chạy ở port 5000)
npm run build          # build production ra dist/
```

Chi tiết các trang, kiểm thử 20/20 PASS: xem [frontend/README.md](frontend/README.md).

## Lộ trình

- [x] Giai đoạn MVP: backend + DB + auth + bảng chữ cái + từ vựng (37/37 test PASS)
- [x] Frontend React MVP: trang chủ, học chữ cái (nghe phát âm), flashcard từ vựng, đăng nhập, admin CRUD (build OK, 20/20 test PASS)
- [x] Ngữ pháp + Kanji: backend 6 bảng + seed 20 mẫu ngữ pháp + 31 Kanji, trang /grammar + /kanji, admin CRUD (33/33 test PASS, build OK)
- [x] Đề thi thử N5 + chấm điểm: backend 11 bảng + 1 đề thi 20 câu (từ vựng/ngữ pháp/Kanji/bảng chữ cái), trang /exams + làm bài bấm giờ + lịch sử, admin CRUD đề/câu hỏi/phương án (36/36 test PASS, build OK)
- [x] Tiến độ học tập, từ yêu thích: backend 14 bảng + trang /progress + /favorites + nút tim ở trang từ vựng + nút hoàn thành bài (38/38 test PASS, build OK)
- [x] Luyện nghe: backend 19 bảng + 6 bài nghe / 12 câu hỏi, trang /listening + lịch sử, admin CRUD (test PASS, build OK)
- [x] Trang hồ sơ + đổi mật khẩu trên giao diện: /profile, 20/20 test PASS, build OK
- [x] Mục Nâng cao N4–N1: cột `level` + migration, mỗi cấp 25 từ vựng / 6 ngữ pháp / 12 Kanji, bảng chữ cái thêm âm đục/bán đục/ghép (208 ký tự), trang /advanced (API 33/33 PASS, build OK)
- [ ] Deploy miễn phí (Cloudflare Pages + Render + Supabase) — code đã chuẩn bị xong, xem [DEPLOY.md](DEPLOY.md); còn cần GitHub + tài khoản Supabase/Render/Cloudflare của bạn

## Tài liệu tham khảo

- NHK World Japanese lessons (bản tiếng Việt) — trang chữ cái Hiragana:
  https://www3.nhk.or.jp/nhkworld/lesson/vi/letters/hiragana.html
  Đây chỉ là **liên kết tham khảo** cho người học và tham khảo cấu trúc trình
  bày bảng chữ cái. Toàn bộ từ vựng, ngữ pháp, Kanji, câu ví dụ và giải thích
  tiếng Việt trong dự án đều được viết gốc, không sao chép nội dung từ NHK
  hay bất kỳ trang web nào khác.

## Cập nhật 2026-12-11: sửa lỗi QA toàn diện + Dark Mode

- Sửa toàn bộ lỗi từ đợt kiểm thử toàn diện (QA-01 đến QA-09 và nhóm lỗi
  thấp): xóa từ vựng đang được yêu thích không còn lỗi 500 (xóa kèm dòng
  yêu thích), danh sách luyện nghe công khai không lộ nguyên văn bài nghe,
  `seed.py` chạy lại sẽ **cập nhật nội dung cũ theo khóa tự nhiên (upsert)**
  mà không đụng dữ liệu người dùng, DB tạo bằng seed được stamp Alembic head
  nên `flask db upgrade` chạy được, nút tạm dừng luyện nghe ổn định, tài
  khoản trùng khác hoa-thường bị chặn, mọi nội dung đều đã gắn bài học
  (thêm 3 bài N5, tổng 12 bài), token hết hạn không đá khỏi trang công khai,
  thẻ chữ cái không kẹt "Đang đọc…". Bảng chữ cái thêm っ/ッ/ー (211 ký tự).
- **Dark Mode**: nút mặt trăng/mặt trời trên Navbar (cả desktop và mobile),
  lựa chọn lưu trong `localStorage`, lần đầu theo chế độ sáng/tối của hệ
  điều hành, áp dụng trước khi vẽ trang nên không nháy trắng.

## Cập nhật 2026-12-12: Romaji Kanji + 240 từ giao tiếp & công việc

- Sửa lỗi nút "Hiện Romaji" ở tab Kanji (mục Nâng cao) không hiện gì:
  bảng `kanji` thêm 3 cột `onyomi_romaji`, `kunyomi_romaji`,
  `example_romaji` (migration `b7c9d2e41a05`), seed nạp romaji cho đủ
  79 chữ (N5 31 + N4–N1 mỗi cấp 12) qua upsert. DB cũ chỉ cần chạy lại
  `python seed.py` — seed tự bổ sung cột nếu thiếu, không mất dữ liệu
  người dùng. Tab Kanji ở `/advanced` và trang Kanji N5 đều hiện/ẩn
  romaji âm On/Kun + câu ví dụ theo nút bật/tắt; form admin Kanji sửa
  được 3 trường romaji.
- Thêm **240 từ vựng giao tiếp & công việc** (`work_vocab_data.py`,
  viết gốc): mỗi cấp N4/N3/N2/N1 thêm 60 từ (họp, điện thoại, email,
  khách hàng, hợp đồng, lương, tăng ca, nhà máy, an toàn lao động,
  phỏng vấn, đồng nghiệp, cấp trên...), gắn 4 bài học mới "Giao tiếp &
  công việc N4/N3/N2/N1". Mỗi cấp nâng cao nay có **85 từ**, tổng từ
  vựng **440** (N5 100), bài học **16**. Trang Nâng cao và danh sách từ
  vựng admin tải hết các trang nên không sót từ nào.
- Kiểm thử: API thật 31/31 PASS (số lượng từng cấp, tìm 会議/残業,
  romaji Kanji, admin CRUD Kanji kèm romaji, 401/403), seed chạy 2 lần
  idempotent trên DB cũ và DB mới, frontend build OK.
