# Japanese N5 Learning — Frontend (MVP)

Frontend React cho website học tiếng Nhật N5. Gọi API Flask ở `../backend/`.
Giao diện tiếng Việt, nội dung tiếng Nhật hiển thị lớn, responsive mobile + desktop.

## Công nghệ

- React 19 + Vite 8 (scaffold bằng `npm create vite@latest frontend -- --template react`)
- React Router 7, Axios 1.x
- Tailwind CSS 4 (qua `@tailwindcss/vite`)
- Phát âm bằng Web Speech API (`speechSynthesis`, `ja-JP`) — không cần file âm thanh

## Chạy cùng backend (Linux — VM này)

```bash
# Terminal 1: backend (port 5000)
cd ../backend
source .venv/bin/activate
python seed.py   # chi can chay 1 lan (idempotent)
python run.py

# Terminal 2: frontend (port 5173)
cd frontend
npm install      # chi can chay 1 lan
npm run dev      # mo http://127.0.0.1:5173
```

## Chạy trên Windows

```powershell
# Terminal 1: backend
cd backend
.venv\Scripts\activate
py seed.py
py run.py

# Terminal 2: frontend
cd frontend
npm install
npm run dev
```

Build production:

```bash
npm run build    # ra thu muc dist/
npm run preview  # xem ban build o http://127.0.0.1:4173
```

## Cấu hình API

URL API **chỉ** lấy từ biến môi trường, không hard-code trong component:

```bash
cp .env.example .env   # VITE_API_URL=http://127.0.0.1:5000/api/v1
```

Khi deploy frontend lên Cloudflare Pages: đặt biến `VITE_API_URL` bằng URL
backend trên Render, vd `https://japanese-n5-api.onrender.com/api/v1`.
File `.env` đã được gitignore, chỉ `.env.example` được commit.

## Trang / route

| Route | Nội dung |
| ----- | -------- |
| `/` | Trang chủ: hero + số liệu thật từ API (bài học, chữ cái, từ vựng), cards điều hướng |
| `/login`, `/register` | Đăng nhập / đăng ký (JWT lưu localStorage, lỗi backend hiển thị tiếng Việt) |
| `/alphabets` | Tab Hiragana/Katakana, lọc theo hàng chữ (a/k/s/t/n/h/m/y/r/w), bấm chữ để nghe phát âm, bật/tắt Romaji |
| `/vocabulary` | Tìm kiếm (tiếng Nhật / Hiragana / Romaji / nghĩa), lọc theo bài học + loại từ, phân trang; chế độ Flashcard (lật thẻ, Trước/Tiếp/Xáo trộn, bật/tắt Romaji); nút tim ❤️ lưu/bỏ từ yêu thích (cần đăng nhập, chưa đăng nhập thì chuyển sang trang đăng nhập) |
| `/progress` | Tiến độ học tập của bạn (cần đăng nhập): thẻ tổng quan bài hoàn thành / từ yêu thích / lượt thi + điểm cao nhất + trung bình, thanh tiến độ từng bài, hoạt động học gần đây |
| `/favorites` | Từ vựng yêu thích của bạn (cần đăng nhập): danh sách đã lưu + chế độ ôn flashcard, nút 💔 bỏ yêu thích |
| `/grammar` | Tìm kiếm mẫu câu (mẫu / Romaji / nghĩa), lọc theo bài học, phân trang; hiển thị mẫu câu lớn, Romaji, nghĩa, giải thích, ví dụ JP + Romaji + dịch Việt, nút nghe ví dụ, bật/tắt Romaji |
| `/kanji` | Tìm kiếm (chữ / nghĩa / âm On / âm Kun), lọc theo bài học + khoảng số nét (1–3, 4–6, 7–9, 10+), lưới thẻ Kanji lớn, nghĩa, âm On/Kun, số nét, ví dụ, nút nghe ví dụ |
| `/lessons`, `/lessons/:id` | Danh sách bài học, chi tiết bài + từ vựng của bài; nút “Đánh dấu đã học xong” (cần đăng nhập) để ghi tiến độ + lịch sử học |
| `/exams` | Danh sách đề thi thử (thời gian, số câu, điểm đạt), nút làm bài |
| `/exams/:id/take` | Làm bài (cần đăng nhập): từng câu một, chuyển câu, đồng hồ đếm ngược tự nộp khi hết giờ, xác nhận trước khi nộp, trang kết quả điểm + đạt/trượt + chi tiết từng câu |
| `/exams/history`, `/exams/history/:attemptId` | Lịch sử làm bài của bạn (mới nhất lên đầu), bấm vào xem lại kết quả chi tiết |
| `/listening` | Danh sách bài luyện nghe (độ khó, số câu hỏi, điểm cao nhất của bạn), nút nghe và làm bài |
| `/listening/:id` | Luyện nghe (cần đăng nhập): phát/tạm dừng/dừng/nghe lại đoạn hội thoại bằng Web Speech API (0.7× mặc định, 1.0×), trả lời câu hỏi nghe hiểu rồi nộp bài → điểm + chi tiết từng câu + transcript mở khóa + nút “Nghe lại với transcript” |
| `/listening/history` | Lịch sử luyện nghe của bạn (mới nhất lên đầu) |
| `/admin` | Chỉ ADMIN (USER thường thấy trang 403). Dashboard số liệu + CRUD Bài học / Từ vựng / Bảng chữ cái / Ngữ pháp / Kanji / Đề thi (câu hỏi + phương án, đúng 1 đáp án đúng mỗi câu) / Luyện nghe (bài nghe + câu hỏi + phương án), xóa có xác nhận |

## Tài khoản demo (seed ở backend)

| Tài khoản | Mật khẩu | Quyền |
| --------- | -------- | ----- |
| `adminloi` | `@adminloi` | ADMIN |
| `user` | `user123` | USER |

## Kết quả kiểm thử (2026-12-09, chạy thật trên VM)

- `npm run build`: **thành công, không lỗi** (98 modules, `dist/index.html` + JS 367 kB / gzip 113 kB, CSS 26 kB).
- Dev server port 5173: `/` → 200, `/alphabets` → 200. `vite preview` bản build: `/` → 200, `/vocabulary` → 200.
- Script kiểm thử `/tmp/test_n5_frontend.py` (gọi đúng các API mà UI dùng, backend chạy thật port 5000): **20/20 PASS** —
  đăng nhập admin/user (200 + token), sai mật khẩu 401; số liệu trang chủ lessons 5 / alphabets 92 /
  vocabulary 100; Hiragana 46, Katakana hàng `a` = 5; tìm `gakusei` = 1, lesson 3 = 12 từ,
  động từ = 14; chi tiết lesson 3; admin POST 201 → PUT 200 → DELETE 200 → GET lại 404;
  user thường POST 403, không token POST 401; đăng ký 201. Từ test và tài khoản test đã dọn sạch
  (vocabulary vẫn 100, users vẫn 2).
- Phát âm Web Speech API: code đã có sẵn, cần trình duyệt thật (Chrome/Edge) để nghe — không kiểm
  chứng được bằng curl trên VM (không có trình duyệt GUI), đã ghi rõ ở đây.

## Kết quả kiểm thử thêm Ngữ pháp + Kanji (2026-12-09, chạy thật trên VM)

- `npm run build`: **thành công, không lỗi** (100 modules, `dist/index.html` + JS 390 kB / gzip 115 kB, CSS 27 kB).
- Dev server port 5173: `/` → 200, `/grammar` → 200, `/kanji` → 200, `/vocabulary` → 200,
  `/admin` → 200. `vite preview` bản build: `/` → 200, `/grammar` → 200, `/kanji` → 200.
  Chuỗi “Ngữ pháp N5”, “Kanji N5” có mặt trong bundle build.
- Backend (server thật port 5000, script `/tmp/test_n5_grammar_kanji.py`): **33/33 PASS** —
  `GET /grammar` → 20, `?q=たいです` → 1, `?lesson_id=3` → 5; `GET /kanji` → 31,
  `?q=日` → 1, `?stroke_count=3` → 8, `?min_strokes=10` → 3, `?lesson_id=5` → 13;
  admin POST → 201, PUT → 200, DELETE → 200 rồi GET → 404 (cả 2 bảng); user thường POST → 403,
  không token POST → 401; dữ liệu cũ không đổi (users 2, lessons 5, alphabets 92, vocabulary 100).
  Dữ liệu test đã dọn sạch (grammar vẫn 20, kanji vẫn 31).

## Kết quả kiểm thử thêm Đề thi thử N5 (2026-12-09, chạy thật trên VM)

- `npm run build`: **thành công, không lỗi** (105 modules, `dist/index.html` + JS 419 kB / gzip 121 kB, CSS 29 kB).
- `vite preview` bản build (port 4173, bind `localhost`): `/` → 200, `/exams` → 200,
  `/exams/history` → 200, `/exams/1/take` → 200, `/admin` → 200. Chuỗi “Thi thử N5”,
  “Lịch sử làm bài” có mặt trong bundle build.
- Backend (server thật port 5000, script `/tmp/test_n5_exams.py`): **36/36 PASS** —
  chi tiết đề khi làm bài không lộ `is_correct`/`explanation`; nộp toàn đúng → 100,
  toàn sai → 0; nộp lần 2 → 400; người khác nộp hộ → 403; admin CRUD đề/câu hỏi/
  phương án OK; xóa đề đã có lượt thi → 400 (chặn đúng quy tắc); dữ liệu cũ không đổi
  (users 2, lessons 5, alphabets 92, vocabulary 100, grammar 20, kanji 31).
  Dữ liệu test đã dọn sạch (exam_attempts 0, chỉ còn đề seed 1 đề / 20 câu / 80 phương án).
- Lưu ý: đồng hồ đếm ngược tự nộp bài và trang kết quả đã code sẵn theo đúng API
  (điểm lấy từ response của backend, không tự tính ở frontend) nhưng chưa được
  bấm thử bằng tay trên trình duyệt GUI — cần mở Chrome/Edge thật để kiểm chứng
  thao tác làm bài, giống như phần phát âm trước đó.

## Kết quả kiểm thử thêm Tiến độ học tập + Từ yêu thích (2026-12-09, chạy thật trên VM)

- `npm run build`: **thành công, không lỗi** (107 modules, `dist/index.html` + JS 435 kB / gzip 124 kB, CSS 29 kB).
  Chuỗi “Tiến độ học tập”, “Từ vựng yêu thích”, “Đánh dấu đã học xong” có mặt trong bundle build.
- Backend (server thật port 5000, script `/tmp/test_progress_api.py`): **38/38 PASS** —
  6 endpoint chưa đăng nhập → 401; overview 5 bài / 0 hoàn thành / 0 từ yêu thích / 0 lượt thi;
  upsert tiến độ (50% → 201 IN_PROGRESS, gửi lại → 200 vẫn 1 dòng); 100% không kèm status
  vẫn IN_PROGRESS (không tự động hoàn thành); `status=COMPLETED` → completed_at + 1 dòng
  `lesson_complete` trong lịch sử; favorite trùng → 409, admin không thấy/xóa được favorite
  của user (404); dữ liệu cũ không đổi, 3 bảng mới đã dọn sạch (đều 0).
- Lưu ý: thanh tiến độ, trang /progress, /favorites và nút tim đã code theo đúng API nhưng
  chưa được bấm thử bằng tay trên trình duyệt GUI — cần mở Chrome/Edge thật để kiểm chứng
  hiển thị và thao tác, giống như phần phát âm và đồng hồ thi trước đó.

## Bổ sung Tiến độ học tập + Từ yêu thích (2026-12-09)

- `LessonDetail.jsx`: mở bài học (đã đăng nhập, bài chưa COMPLETED) thì tự ghi
  `POST /progress` `IN_PROGRESS` + `POST /history` `lesson_view` (1 lần / 1 lần
  mở trang); nút “Đánh dấu đã học xong” dùng `POST /progress/{id}/complete`.
  Trang `/progress` dùng `overall_percent` từ API (trung bình % các bài).
- `src/services/api.js`: thêm `progressApi.complete`,
  `progressApi.favoriteStatus` và `historyApi` (list/create).
- Build lại sau khi sửa: **thành công, không lỗi** (107 modules, JS 435 kB /
  gzip 124 kB). Preview bản build: `/`, `/progress`, `/favorites`, `/lessons/1`
  đều → 200. Backend: script mới `/tmp/test_progress_new.py` **49/49 PASS**,
  bộ test cũ `/tmp/test_progress_api.py` **38/38 PASS** (không regression).
  Lưu ý như trên: luồng mở bài → ghi tiến độ/lịch sử chưa được bấm thử bằng
  tay trên trình duyệt GUI.

## Kết quả kiểm thử thêm Luyện nghe N5 (2026-12-09)

- Trang mới: `/listening` (danh sách bài nghe + điểm cao nhất từng bài),
  `/listening/:id` (điều khiển phát: Phát / Tạm dừng / Tiếp tục / Dừng /
  Nghe lại, tốc độ 0.7× mặc định và 1.0×, dùng `utils/speech.js` mở rộng
  thêm `playListening` / `pauseSpeech` / `resumeSpeech` / `stopSpeech`;
  trả lời câu hỏi rồi nộp bài → hiện điểm, từng câu đúng/sai + giải thích,
  transcript tiếng Nhật + Romaji + dịch Việt vừa mở khóa, nút
  “Nghe lại với transcript”), `/listening/history` (lịch sử luyện nghe).
- `src/services/api.js`: thêm `listeningApi` (list/get/submit/history/
  getAttempt + admin CRUD bài/câu hỏi/phương án).
- Navbar: link “Luyện nghe” (desktop + mobile). Trang chủ: thêm số liệu
  “Bài nghe” + card “Luyện nghe N5”. Trang Admin: tab “Luyện nghe” +
  `ListeningManager` (CRUD bài nghe, câu hỏi, phương án — đúng pattern
  ExamManager, 1 đáp án đúng/câu; transcript mặc định = đoạn nghe).
- Build: **thành công, không lỗi** (110 modules, JS 464 kB / gzip 128 kB).
  Preview bản build: `/`, `/listening`, `/listening/1`,
  `/listening/history`, `/admin` đều → 200; chuỗi “Luyện nghe” và
  “Nghe lại với transcript” có trong bundle. Backend:
  `/tmp/test_n5_listening.py` 36/37 PASS ở lần chạy cuối (1 FAIL là kỳ
  vọng sai của script khi chạy test 2 lần; kiểm tra thủ công thêm 4 case
  về tách biệt dữ liệu đều PASS). Lưu ý như trên: nút Phát/Tạm dừng/
  Nghe lại và trang kết quả chưa được bấm thử bằng tay trên trình duyệt
  GUI — cần mở Chrome/Edge thật để nghe kiểm chứng giọng đọc.

## Kết quả kiểm thử thêm Hồ sơ + Đổi mật khẩu trên UI (2026-12-09)

- Trang mới `/profile` (bọc `ProtectedRoute`): hiển thị thông tin từ
  `GET /auth/me` (tên đăng nhập, email, họ tên, vai trò, trạng thái, ngày
  tham gia), form sửa họ tên + email (validate định dạng email ở client,
  lỗi backend hiển thị bằng tiếng Việt có dấu), lưu xong cập nhật ngay
  `AuthContext` nên tên trên Navbar đổi theo không cần đăng nhập lại.
- Mục Đổi mật khẩu: mật khẩu hiện tại, mật khẩu mới, nhập lại; kiểm tra ở
  client (mật khẩu mới ≥ 8 ký tự, nhập lại phải khớp) + hiển thị lỗi backend
  (sai mật khẩu cũ → “Mật khẩu cũ không đúng, vui lòng kiểm tra lại.”);
  đổi xong báo thành công và xóa trắng form. Không ghi log hay hiển thị
  giá trị mật khẩu ở đâu.
- `src/services/api.js`: thêm `userApi` (updateProfile/changePassword).
  `AuthContext`: thêm `updateUser`. Navbar: tên người dùng (desktop) và
  link “Hồ sơ” (mobile) đều dẫn tới `/profile`; đăng xuất vẫn hoạt động.
- Tóm tắt học tập trên trang hồ sơ dùng `progressApi.overview()` có sẵn
  (bài hoàn thành, từ yêu thích, lượt thi, điểm cao nhất) + link tới
  `/progress`. Không có avatar: model `User` không có trường avatar nên
  không làm upload ảnh đại diện.
- Build: **thành công, không lỗi** (111 modules, JS 474 kB / gzip 130 kB).
  Preview bản build: `/`, `/profile`, `/progress` đều → 200; chuỗi
  “Hồ sơ của tôi”, “Đổi mật khẩu” có trong bundle. Backend:
  `/tmp/test_n5_profile.py` **20/20 PASS** (xem backend/README.md).
  Lưu ý như trên: trang hồ sơ chưa được bấm thử bằng tay trên trình duyệt
  GUI — cần mở Chrome/Edge thật để kiểm chứng form.

## Sửa lỗi QA trắc nghiệm + phát âm (2026-12-11)

- Phương án trắc nghiệm thi thử/luyện nghe được backend xáo trộn thứ tự
  hiển thị mỗi lần tải đề/bài nghe (đáp án đúng trong seed nằm đầu tiên,
  không xáo thì chọn toàn đáp án đầu là 100 điểm). Chấm điểm vẫn theo
  `selected_option_id` như cũ; admin vẫn xem được đáp án đúng.
- Phát âm: nếu máy chưa có giọng tiếng Nhật, web vẫn thử đọc với
  `lang=ja-JP` và hiện cảnh báo hướng dẫn cài giọng trên Windows
  (Settings > Time & language > Speech > Add voices, chọn Japanese).
  Hãy dùng Chrome hoặc Edge và kiểm tra loa/âm lượng nếu không nghe thấy.
- Kiểm chứng: build thành công, preview `/exams`, `/listening`,
  `/grammar` đều 200; test mock `speechSynthesis` bằng Node đạt (chọn
  giọng Nhật sau `voiceschanged`, cảnh báo khi thiếu giọng, vẫn thử đọc).
  Chưa nghe được âm thanh thật trên máy kiểm thử (không có trình duyệt GUI).


## Mục Nâng cao N4–N1 (2026-12-11)

- Trang mới `/advanced` + link "Nâng cao" trên Navbar (desktop + mobile):
  chọn cấp độ N4/N3/N2/N1, tab Từ vựng / Ngữ pháp / Kanji, tìm kiếm trong
  cấp độ đã chọn, bật/tắt Romaji, nút nghe phát âm (từ vựng đọc hiragana
  như đã sửa trước đó, ngữ pháp/Kanji đọc câu ví dụ).
- Trang N5 cũ (`/vocabulary`, `/grammar`, `/kanji`) mặc định lọc
  `level=N5` nên không bị trộn nội dung nâng cao.
- Trang bảng chữ cái thêm nhóm lọc Âm đục / Âm bán đục / Âm ghép và tải
  tối đa 250 ký tự để hiện đủ 104 chữ mỗi bảng.
- Trang Admin: form từ vựng/ngữ pháp/Kanji thêm chọn cấp độ JLPT
  (N5–N1); danh sách admin tải tối đa 300 mục để không bị cắt khi từ
  vựng lên 200. Trang chủ thêm card "Nâng cao N4–N1".
- Build thành công (112 modules); preview `/`, `/advanced`,
  `/vocabulary`, `/grammar`, `/kanji`, `/alphabets`, `/admin` đều → 200.
  Chưa bấm thử bằng tay trên trình duyệt GUI (giống các phần trước) —
  cần mở Chrome/Edge thật để nghe phát âm mục Nâng cao.

## Chưa làm (bước tiếp theo)

1. Deploy: Cloudflare Pages (frontend) + Render (backend) + Supabase (Postgres).

## Dark Mode + sửa lỗi QA frontend (2026-12-11)

- Dark Mode: nút icon mặt trăng/mặt trời trên Navbar (desktop + mobile),
  lưu `localStorage` key `theme`, mặc định theo `prefers-color-scheme`,
  script trong `index.html` áp class `dark` trước khi vẽ (không nháy trắng).
  Tailwind v4 class-based qua `@custom-variant dark` trong `src/index.css`;
  toàn bộ trang/component đã có `dark:` styles, giao diện sáng giữ nguyên.
- QA-05: trạng thái phát luyện nghe theo callback `onEnd/onError`, bỏ poll
  500ms (nút Tạm dừng/Dừng không còn bị khóa nhầm). QA-08: token hết hạn ở
  trang công khai chỉ xóa session, không redirect /login. QA-09: lượt đọc bị
  thay thế báo `onEnd` cho thẻ cũ, không kẹt "Đang đọc…".
- Admin sửa bài luyện nghe lấy chi tiết qua `GET /listening/admin/{id}`
  (danh sách công khai không còn `audio_text`).
