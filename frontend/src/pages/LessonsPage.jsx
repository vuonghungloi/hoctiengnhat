import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiErrorMessage, lessonApi } from '../services/api'

const TYPE_LABEL = { alphabet: 'Bảng chữ cái', vocabulary: 'Từ vựng', grammar: 'Ngữ pháp', kanji: 'Kanji' }

export default function LessonsPage() {
  const [lessons, setLessons] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    lessonApi
      .list({ per_page: 100 })
      .then((res) => setLessons(res.data.data || []))
      .catch((err) => setError(apiErrorMessage(err, 'Không tải được danh sách bài học.')))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">Bài học</h1>
      <p className="text-gray-600 dark:text-gray-300 mt-1">Học theo từng chủ đề, từ bảng chữ cái đến từ vựng giao tiếp.</p>
      {loading && <p className="py-12 text-center text-gray-500 dark:text-gray-400">Đang tải bài học…</p>}
      {error && <p className="mt-4 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}
      <div className="mt-6 grid md:grid-cols-2 gap-4">
        {lessons.map((lesson, i) => (
          <Link
            key={lesson.id}
            to={`/lessons/${lesson.id}`}
            className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 hover:shadow-md hover:-translate-y-0.5 transition"
          >
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 flex items-center justify-center font-bold">
                {i + 1}
              </span>
              <span className="text-xs px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200">
                {TYPE_LABEL[lesson.lesson_type] || lesson.lesson_type || 'Bài học'} · {lesson.level}
              </span>
            </div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-50 mt-3">{lesson.title}</h2>
            {lesson.description && <p className="text-gray-600 dark:text-gray-300 mt-1">{lesson.description}</p>}
            <span className="inline-block mt-3 text-red-600 dark:text-red-400 font-medium text-sm">Mở bài học →</span>
          </Link>
        ))}
      </div>
      {!loading && lessons.length === 0 && !error && (
        <p className="py-8 text-center text-gray-500 dark:text-gray-400">Chưa có bài học nào.</p>
      )}
    </div>
  )
}
