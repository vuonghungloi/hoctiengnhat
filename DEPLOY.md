# Deploy miễn phí — Japanese N5 Learning

Kế hoạch gốc: **Cloudflare Pages (frontend) + Render (backend) + Supabase (Postgres)**.
Tối 2026-12-09 đã chuẩn bị sẵn phần code để deploy được, còn 3 bước cần tài
khoản của bạn nên chưa bấm deploy thay bạn được.

## Đã chuẩn bị xong (đã kiểm chứng tối 2026-12-09)

- `backend/requirements.txt`: thêm `gunicorn==23.0.0` — Render chạy production
  bằng gunicorn, không dùng dev server của Flask nữa.
- `backend/wsgi.py` + `render.yaml`: Render đọc `render.yaml` là tạo được web
  service, lệnh chạy `flask db upgrade && python seed.py && gunicorn ... wsgi:app`.
- `backend/run.py`: `debug=True` cứng đã bỏ — debug chỉ bật khi `FLASK_DEBUG=1`.
  Lỗi này mà deploy nguyên bản thì server chạy debug trên mạng.
- `backend/config.py`: chuẩn hoá `DATABASE_URL`. Supabase có thể cấp URL dạng
  `postgres://` mà SQLAlchemy 2 + psycopg3 không hiểu (báo `NoSuchModuleError`,
  đã kiểm chứng); giờ cả `postgres://` và `postgresql://` đều đổi thành
  `postgresql+psycopg://`. SQLite local không đổi.
- `backend/app/__init__.py`: CORS siết được bằng biến `CORS_ORIGINS` — đặt bằng
  domain Cloudflare Pages thật khi deploy, không để mở tất cả.
- Kiểm chứng bằng gunicorn thật trên máy này: `/api/v1/health` trả `ok`,
  đăng nhập `user / user123` lấy được token, `/lessons` và `/vocabulary` trả
  đúng dữ liệu. DB không đổi: users 2, lessons 5, vocabulary 100, exams 1.

## Còn thiếu — cần bạn (không làm thay được)

1. **GitHub**: repo local đã tạo xong sáng 2026-12-10 — đã `git init`, commit
   đầu tiên `46d86c4` gồm 81 file (không commit `.env`, `instance/*.db`,
   `node_modules/`, `dist/`, `.venv/` — đã có trong `.gitignore`). Chỉ còn
   tạo repo trống trên GitHub rồi `git remote add origin ...` + `git push`.
2. **Tài khoản Supabase + Render + Cloudflare**: cần đăng nhập bằng tài khoản
   của bạn để tạo DB và service. Mình không tự tạo tài khoản thay bạn được.

## Các bước deploy (theo đúng thứ tự)

### 1. GitHub (repo local đã xong, chỉ còn tạo repo trống trên GitHub)
```bash
cd japanese-n5
git log --oneline   # phải thấy: 46d86c4 Japanese N5 Learning — san sang deploy
# Tao repo trong tren github.com (de trong, khong tick README), roi:
git remote add origin https://github.com/<ten-ban>/japanese-n5.git
git push -u origin main
```

### 2. Supabase — database Postgres
- Vào supabase.com → New project → đặt tên, đặt **Database password** mạnh, ghi lại.
- Vào Project Settings → Database → copy **Connection string** (URI).
- Lưu ý: URL có dạng `postgresql://postgres.<ref>:<mat-khau>@aws-.../postgres`.
  Nếu thấy `postgres://` thì cứ dán nguyên, code đã tự chuẩn hoá.

### 3. Render — backend
- Vào render.com → New → Blueprint → chọn repo `japanese-n5` → Apply.
  Render đọc `render.yaml`, tự tạo service `japanese-n5-api` (free).
- Vào service → Environment, thêm 2 biến:
  - `DATABASE_URL` = connection string Supabase ở bước 2.
  - `CORS_ORIGINS` = để trống tạm, điền sau bước 4.
- `SECRET_KEY` và `JWT_SECRET_KEY` Render đã tự sinh (`generateValue: true`).
- Lần deploy đầu: Render chạy `flask db upgrade` (tạo 19 bảng) rồi `seed.py`
  (nạp 2 tài khoản, 5 bài học, 92 chữ cái, 100 từ vựng, 20 ngữ pháp, 31 Kanji,
  1 đề thi 20 câu, 6 bài nghe). Chờ deploy xong, mở
  `https://japanese-n5-api.onrender.com/api/v1/health` phải thấy `{"status":"ok"}`.
- Lưu ý gói free: Render ngủ sau ~15 phút không có lượt truy cập, lần gọi đầu
  sau đó chờ ~30–60 giây mới tỉnh. Đây là giới hạn của gói miễn phí, không
  phải lỗi code.

### 4. Cloudflare Pages — frontend
- Vào dash.cloudflare.com → Workers & Pages → Create → Pages → Connect to Git
  → chọn repo `japanese-n5`.
- Build settings: Root directory `frontend`, Build command `npm run build`,
  Output directory `dist`.
- Environment variable (bắt buộc, đặt **trước khi build** vì Vite nhúng vào
  lúc build, đổi sau phải build lại):
  - `VITE_API_URL` = `https://japanese-n5-api.onrender.com/api/v1`
- Deploy xong sẽ có domain dạng `https://japanese-n5.pages.dev` — ghi lại.

### 5. Khoá CORS lại
- Quay lại Render → Environment → đặt `CORS_ORIGINS` =
  `https://japanese-n5.pages.dev` (domain thật ở bước 4) → Save, Render deploy lại.
- Mở web, đăng nhập `user / user123`, thử mở `/vocabulary` và `/listening`:
  nếu hiện dữ liệu là xong.

### 6. Sau khi lên mạng — đổi ngay
- Tài khoản demo `adminloi / @adminloi` và `user / user123` ai cũng biết (ghi
  trong README). Vào `/profile` đổi mật khẩu cả hai ngay sau khi deploy xong,
  hoặc xoá tài khoản demo nếu chỉ để demo cho thầy xem thì đổi mật khẩu là đủ.

## Kiểm tra nhanh sau deploy

| Kiểm tra | Kết quả đúng |
| --- | --- |
| `GET /api/v1/health` | `{"status":"ok"}` |
| Đăng nhập `user` | Trả `access_token` |
| Trang chủ web | Hiện 5 bài học, 92 chữ cái, 100 từ vựng |
| `/listening` | Nghe được bằng giọng máy (Chrome/Edge) |
| Đổi mật khẩu sai mật khẩu cũ | Báo lỗi, mật khẩu cũ vẫn dùng được |

## Nếu deploy lỗi — tra theo lỗi

| Lỗi | Nguyên nhân thường gặp |
| --- | --- |
| `NoSuchModuleError: postgres` | URL còn dạng `postgres://` mà code cũ chưa chuẩn hoá — pull code mới nhất đã sửa ở `config.py` rồi deploy lại |
| Build Render lỗi `psycopg` | `requirements.txt` thiếu `psycopg[binary]` — đã có sẵn, kiểm tra lại file đã push lên GitHub chưa |
| Frontend gọi API lỗi CORS | `CORS_ORIGINS` trên Render chưa khớp domain Pages, hoặc `VITE_API_URL` đặt sau khi build |
| Trang trắng, API 404 | `VITE_API_URL` sai (thiếu `/api/v1` ở cuối) |
| Lần mở đầu chậm ~1 phút | Render free đang ngủ, chờ rồi tải lại — bình thường |
