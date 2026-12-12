import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiErrorMessage, progressApi } from '../services/api'

const STATUS_LABEL = {
  NOT_STARTED: 'Chưa học',
  IN_PROGRESS: 'Đang học',
  COMPLETED: 'Đã hoàn thành',
}

const ACTIVITY_LABEL = {
  lesson_study: 'Học bài',
  lesson_complete: 'Hoàn thành bài',
  vocab_review: 'Ôn từ vựng',
  exam: 'Làm đề thi',
}

function formatDuration(seconds) {
  if (!seconds) return '0 phút'
  if (seconds < 60) return `${seconds} giây`
  const m = Math.round(seconds / 60)
  return `${m} phút`
}

export default function ProgressPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    progressApi
      .overview()
      .then((res) => setData(res.data.data))
      .catch((err) => setError(apiErrorMessage(err, 'Không tải được tiến độ học.')))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="py-16 text-center text-gray-500 dark:text-gray-400">Đang tải tiến độ…</p>
  if (error || !data) {
    return (
      <div className="text-center py-16">
        <p className="text-red-700 dark:text-red-300">{error || 'Không tải được tiến độ học.'}</p>
        <Link to="/" className="text-red-600 dark:text-red-400 font-medium inline-block mt-3">
          ← Về trang chủ
        </Link>
      </div>
    )
  }

  const lessons = data.lessons || {}
  const words = data.words || {}
  const exams = data.exams || {}
  const perLesson = lessons.per_lesson || []
  const totalLessons = lessons.total || 0
  // % tong the = trung binh % cac bai (backend tra ve); fallback = ti le bai
  // da hoan thanh neu API cu khong co field nay.
  const overallPercent =
    lessons.overall_percent != null
      ? Math.round(lessons.overall_percent)
      : totalLessons
        ? Math.round(((lessons.completed || 0) / totalLessons) * 100)
        : 0

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">Tiến độ học tập</h1>
      <p className="text-gray-600 dark:text-gray-300 mt-1">Tổng quan quá trình học N5 của bạn: bài học, từ vựng và thi thử.</p>

      {/* The tong quan */}
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Bài đã hoàn thành</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-gray-50 mt-1">
            {lessons.completed || 0}
            <span className="text-lg text-gray-400 dark:text-gray-500"> / {totalLessons}</span>
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{overallPercent}% toàn bộ khóa học</p>
          <div className="mt-2 h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
            <div className="h-full bg-red-600 rounded-full" style={{ width: `${overallPercent}%` }} />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Từ vựng yêu thích</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-gray-50 mt-1">
            {words.favorited || 0}
            <span className="text-lg text-gray-400 dark:text-gray-500"> / {words.total || 0}</span>
          </p>
          <Link to="/favorites" className="text-sm text-red-600 dark:text-red-400 font-medium hover:underline">
            Xem từ đã lưu →
          </Link>
        </div>
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Lượt thi thử đã nộp</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-gray-50 mt-1">{exams.attempts || 0}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Đạt {exams.passed || 0} lượt (≥ 60 điểm)
          </p>
        </div>
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Điểm thi thử</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-gray-50 mt-1">
            {exams.best_score != null ? `${exams.best_score} điểm` : '—'}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {exams.avg_score != null ? `Trung bình ${exams.avg_score} điểm` : 'Chưa làm bài thi nào'}
          </p>
          <Link to="/exams/history" className="text-sm text-red-600 dark:text-red-400 font-medium hover:underline">
            Xem lịch sử thi →
          </Link>
        </div>
      </div>

      {/* Tien do tung bai */}
      <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mt-8 mb-3">Tiến độ từng bài học</h2>
      {perLesson.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400">Chưa có bài học nào.</p>
      ) : (
        <div className="space-y-3">
          {perLesson.map((p) => (
            <div key={p.lesson_id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link to={`/lessons/${p.lesson_id}`} className="font-bold text-gray-900 dark:text-gray-50 hover:text-red-700 dark:hover:text-red-300">
                  {p.lesson_title}
                </Link>
                <span
                  className={`text-xs px-2 py-1 rounded-full font-medium ${
                    p.status === 'COMPLETED'
                      ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                      : p.status === 'IN_PROGRESS'
                        ? 'bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {STATUS_LABEL[p.status] || p.status}
                  {p.status === 'COMPLETED' && ' ✓'}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex-1 h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${p.status === 'COMPLETED' ? 'bg-green-500' : 'bg-red-600'}`}
                    style={{ width: `${p.completion_percent || 0}%` }}
                  />
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200 w-12 text-right">
                  {p.completion_percent || 0}%
                </span>
              </div>
              {p.completed_at && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Hoàn thành: {new Date(p.completed_at).toLocaleString('vi-VN')}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Lich su hoc gan day */}
      <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mt-8 mb-3">Hoạt động gần đây</h2>
      {(data.recent_history || []).length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400">
          Chưa có hoạt động học nào được ghi lại. Hãy mở một{' '}
          <Link to="/lessons" className="text-red-600 dark:text-red-400 font-medium">
            bài học
          </Link>{' '}
          và đánh dấu hoàn thành khi học xong.
        </p>
      ) : (
        <div className="space-y-2">
          {data.recent_history.map((h) => (
            <div
              key={h.id}
              className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <p className="font-medium text-gray-900 dark:text-gray-50">
                  {ACTIVITY_LABEL[h.activity_type] || h.activity_type}
                  {h.lesson_title ? ` — ${h.lesson_title}` : ''}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {h.study_date ? new Date(h.study_date).toLocaleString('vi-VN') : '—'}
                </p>
              </div>
              <span className="text-sm text-gray-600 dark:text-gray-300">{formatDuration(h.duration_seconds)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
