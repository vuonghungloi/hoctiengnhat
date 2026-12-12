import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiErrorMessage, examApi } from '../services/api'

export default function ExamHistoryPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    examApi
      .history({ per_page: 100 })
      .then((res) => setItems(res.data.data || []))
      .catch((err) => setError(apiErrorMessage(err, 'Không tải được lịch sử làm bài.')))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">Lịch sử làm bài</h1>
      <p className="text-gray-600 dark:text-gray-300 mt-1">Các lượt thi thử N5 bạn đã nộp, mới nhất lên đầu.</p>

      {error && <p className="mt-4 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}
      {loading && <p className="py-12 text-center text-gray-500 dark:text-gray-400">Đang tải…</p>}

      {!loading && (
        <div className="mt-5 space-y-3">
          {items.map((a) => (
            <Link
              key={a.id}
              to={`/exams/history/${a.id}`}
              className="block bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 hover:shadow-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-gray-900 dark:text-gray-50">{a.exam_title || `Đề thi #${a.exam_id}`}</p>
                {a.status === 'submitted' ? (
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-bold ${
                      a.score >= 60 ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
                    }`}
                  >
                    {a.score} điểm
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full text-sm font-medium bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200">
                    Đang làm dở
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Bắt đầu: {a.started_at ? new Date(a.started_at).toLocaleString('vi-VN') : '—'}
                {a.submitted_at && ` · Nộp: ${new Date(a.submitted_at).toLocaleString('vi-VN')}`}
                {' · '}
                {a.status === 'submitted' ? 'Xem chi tiết →' : 'Chưa nộp'}
              </p>
            </Link>
          ))}
          {items.length === 0 && (
            <p className="py-8 text-center text-gray-500 dark:text-gray-400">
              Bạn chưa làm bài thi nào.{' '}
              <Link to="/exams" className="text-red-600 dark:text-red-400 font-medium hover:underline">
                Làm bài thi thử ngay →
              </Link>
            </p>
          )}
        </div>
      )}
    </div>
  )
}
