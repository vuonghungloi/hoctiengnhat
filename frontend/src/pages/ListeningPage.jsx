import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiErrorMessage, listeningApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

const DIFFICULTY_LABEL = { 1: 'Dễ', 2: 'Trung bình', 3: 'Khó' }

export default function ListeningPage() {
  const { user } = useAuth()
  const [exercises, setExercises] = useState([])
  const [bestScores, setBestScores] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    ;(async () => {
      try {
        const res = await listeningApi.list({ per_page: 100 })
        setExercises(res.data.data || [])
        // Diem cao nhat moi bai (neu da dang nhap va tung luyen nghe).
        if (user) {
          try {
            const h = await listeningApi.history({ per_page: 100 })
            const best = {}
            for (const a of h.data.data || []) {
              if (a.score != null) {
                best[a.exercise_id] = Math.max(best[a.exercise_id] ?? -1, a.score)
              }
            }
            setBestScores(best)
          } catch {
            // Khong co lich su thi bo qua, khong chan danh sach bai nghe.
          }
        }
      } catch (err) {
        setError(apiErrorMessage(err, 'Không tải được danh sách bài luyện nghe.'))
      } finally {
        setLoading(false)
      }
    })()
  }, [user])

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">Luyện nghe N5</h1>
      <p className="text-gray-600 dark:text-gray-300 mt-1">
        Nghe đoạn hội thoại tiếng Nhật rồi trả lời câu hỏi nghe hiểu. Âm thanh do trình duyệt đọc
        bằng Web Speech API (giọng tiếng Nhật, tốc độ chậm) — không cần tải file mp3. Bản ghi
        (transcript) chỉ hiện ra <strong>sau khi bạn nộp bài</strong>, để luyện nghe thật.
      </p>

      <div className="mt-4">
        <Link to="/listening/history" className="text-red-600 dark:text-red-400 font-medium hover:underline">
          Xem lịch sử luyện nghe của bạn →
        </Link>
      </div>

      {error && <p className="mt-4 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}
      {loading && <p className="py-12 text-center text-gray-500 dark:text-gray-400">Đang tải bài luyện nghe…</p>}

      {!loading && (
        <div className="mt-5 space-y-4">
          {exercises.map((e) => (
            <article key={e.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50">{e.title}</h2>
                  {e.description && <p className="text-gray-600 dark:text-gray-300 mt-1">{e.description}</p>}
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                    🎧 {e.total_questions} câu hỏi nghe hiểu · Độ khó:{' '}
                    {DIFFICULTY_LABEL[e.difficulty] || e.difficulty}
                    {!e.is_active && <span className="ml-2 text-amber-700 dark:text-amber-300 font-medium">· Tạm dừng</span>}
                    {bestScores[e.id] != null && (
                      <span className="ml-2 font-medium text-green-700 dark:text-green-300">
                        · Điểm cao nhất: {bestScores[e.id]}/100
                      </span>
                    )}
                  </p>
                </div>
                {e.is_active &&
                  (user ? (
                    <Link
                      to={`/listening/${e.id}`}
                      className="px-5 py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 shrink-0"
                    >
                      Nghe và làm bài →
                    </Link>
                  ) : (
                    <Link
                      to="/login"
                      className="px-5 py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 shrink-0"
                    >
                      Đăng nhập để luyện nghe
                    </Link>
                  ))}
              </div>
            </article>
          ))}
          {exercises.length === 0 && <p className="py-8 text-center text-gray-500 dark:text-gray-400">Chưa có bài luyện nghe nào.</p>}
        </div>
      )}
    </div>
  )
}
