import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiErrorMessage, examApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

export default function ExamsPage() {
  const { user } = useAuth()
  const [exams, setExams] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    examApi
      .list({ per_page: 100 })
      .then((res) => setExams(res.data.data || []))
      .catch((err) => setError(apiErrorMessage(err, 'Không tải được danh sách đề thi.')))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">Thi thử N5</h1>
      <p className="text-gray-600 dark:text-gray-300 mt-1">
        Đề thi trắc nghiệm tổng hợp từ vựng, ngữ pháp, Kanji và bảng chữ cái. Chấm điểm tự động
        ngay sau khi nộp bài, có giải thích từng câu.
      </p>

      <div className="mt-4">
        <Link to="/exams/history" className="text-red-600 dark:text-red-400 font-medium hover:underline">
          Xem lịch sử làm bài của bạn →
        </Link>
      </div>

      {error && <p className="mt-4 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}
      {loading && <p className="py-12 text-center text-gray-500 dark:text-gray-400">Đang tải đề thi…</p>}

      {!loading && (
        <div className="mt-5 space-y-4">
          {exams.map((e) => (
            <article key={e.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50">{e.title}</h2>
                  {e.description && <p className="text-gray-600 dark:text-gray-300 mt-1">{e.description}</p>}
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                    ⏱ {e.duration_minutes} phút · {e.total_questions} câu hỏi · Điểm đạt:{' '}
                    {e.pass_score}/100
                    {!e.is_active && <span className="ml-2 text-amber-700 dark:text-amber-300 font-medium">· Tạm dừng</span>}
                  </p>
                </div>
                {e.is_active &&
                  (user ? (
                    <Link
                      to={`/exams/${e.id}/take`}
                      className="px-5 py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 shrink-0"
                    >
                      Làm bài →
                    </Link>
                  ) : (
                    <Link
                      to="/login"
                      className="px-5 py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 shrink-0"
                    >
                      Đăng nhập để làm bài
                    </Link>
                  ))}
              </div>
            </article>
          ))}
          {exams.length === 0 && <p className="py-8 text-center text-gray-500 dark:text-gray-400">Chưa có đề thi nào.</p>}
        </div>
      )}
    </div>
  )
}
