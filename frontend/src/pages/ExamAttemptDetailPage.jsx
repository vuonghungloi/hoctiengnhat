import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiErrorMessage, examApi } from '../services/api'
import ExamResult from '../components/ExamResult'

export default function ExamAttemptDetailPage() {
  const { attemptId } = useParams()
  const [attempt, setAttempt] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    examApi
      .getAttempt(attemptId)
      .then((res) => setAttempt(res.data.data))
      .catch((err) => setError(apiErrorMessage(err, 'Không tải được lượt thi này.')))
      .finally(() => setLoading(false))
  }, [attemptId])

  if (loading) return <p className="py-12 text-center text-gray-500 dark:text-gray-400">Đang tải…</p>
  if (error || !attempt) {
    return (
      <div className="text-center py-16">
        <p className="text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2 inline-block">
          {error || 'Không tìm thấy lượt thi.'}
        </p>
        <p className="mt-4">
          <Link to="/exams/history" className="text-red-600 dark:text-red-400 font-medium hover:underline">
            ← Quay lại lịch sử làm bài
          </Link>
        </p>
      </div>
    )
  }

  if (attempt.status !== 'submitted') {
    return (
      <div className="text-center py-16">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50">Lượt thi đang làm dở</h1>
        <p className="text-gray-600 dark:text-gray-300 mt-2">Lượt thi này chưa được nộp nên chưa có kết quả.</p>
        <Link
          to={`/exams/${attempt.exam_id}/take`}
          className="inline-block mt-4 px-5 py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700"
        >
          Làm tiếp →
        </Link>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">
        Kết quả: {attempt.exam_title || `Đề thi #${attempt.exam_id}`}
      </h1>
      <div className="mt-5">
        <ExamResult result={attempt} />
      </div>
      <div className="mt-6">
        <Link to="/exams/history" className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800">
          ← Lịch sử làm bài
        </Link>
      </div>
    </div>
  )
}
