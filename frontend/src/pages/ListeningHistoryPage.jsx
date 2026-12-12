import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiErrorMessage, listeningApi } from '../services/api'

export default function ListeningHistoryPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    listeningApi
      .history({ per_page: 100 })
      .then((res) => setItems(res.data.data || []))
      .catch((err) => setError(apiErrorMessage(err, 'Không tải được lịch sử luyện nghe.')))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">Lịch sử luyện nghe</h1>
      <p className="text-gray-600 dark:text-gray-300 mt-1">Các lượt luyện nghe bạn đã nộp, mới nhất lên đầu.</p>

      {error && <p className="mt-4 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}
      {loading && <p className="py-12 text-center text-gray-500 dark:text-gray-400">Đang tải…</p>}

      {!loading && (
        <div className="mt-5 space-y-3">
          {items.map((a) => (
            <div key={a.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-gray-900 dark:text-gray-50">{a.exercise_title || `Bài nghe #${a.exercise_id}`}</p>
                <span
                  className={`px-3 py-1 rounded-full text-sm font-bold ${
                    a.score >= 50 ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
                  }`}
                >
                  {a.score} điểm
                </span>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Nộp: {a.submitted_at ? new Date(a.submitted_at).toLocaleString('vi-VN') : '—'}
                {' · '}
                <Link to={`/listening/${a.exercise_id}`} className="text-red-600 dark:text-red-400 font-medium hover:underline">
                  Nghe lại bài này →
                </Link>
              </p>
            </div>
          ))}
          {items.length === 0 && (
            <p className="py-8 text-center text-gray-500 dark:text-gray-400">
              Bạn chưa luyện nghe bài nào.{' '}
              <Link to="/listening" className="text-red-600 dark:text-red-400 font-medium hover:underline">
                Luyện nghe ngay →
              </Link>
            </p>
          )}
        </div>
      )}
    </div>
  )
}
