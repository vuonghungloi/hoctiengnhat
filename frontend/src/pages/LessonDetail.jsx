import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiErrorMessage, historyApi, lessonApi, progressApi, vocabularyApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { speakWithFeedback } from '../utils/speech'

export default function LessonDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [lesson, setLesson] = useState(null)
  const [words, setWords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [myProgress, setMyProgress] = useState(null)
  const [progressMsg, setProgressMsg] = useState('')
  const [speechError, setSpeechError] = useState('')
  const [savingProgress, setSavingProgress] = useState(false)
  // Ghi luot xem bai 1 lan moi lan mo trang (tranh goi lap khi re-render).
  const viewRecordedRef = useRef(null)

  useEffect(() => {
    setLoading(true)
    Promise.all([lessonApi.get(id), vocabularyApi.list({ lesson_id: id, per_page: 300 })])
      .then(([lessonRes, vocabRes]) => {
        setLesson(lessonRes.data.data)
        setWords(vocabRes.data.data || [])
      })
      .catch((err) => setError(apiErrorMessage(err, 'Không tải được bài học.')))
      .finally(() => setLoading(false))
  }, [id])

  // Tien do cua chinh nguoi dang dang nhap tren bai nay (neu co).
  // Mo bai hoc: neu chua hoan thanh thi ghi IN_PROGRESS + 1 dong lich su
  // lesson_view (khong ghi lai neu bai da COMPLETED).
  useEffect(() => {
    if (!user) {
      setMyProgress(null)
      return
    }
    viewRecordedRef.current = null
    progressApi
      .overview()
      .then((res) => {
        const entry = (res.data.data?.lessons?.per_lesson || []).find(
          (p) => p.lesson_id === Number(id),
        )
        setMyProgress(entry || null)
        if (entry?.status !== 'COMPLETED' && viewRecordedRef.current !== id) {
          viewRecordedRef.current = id
          progressApi
            .update({ lesson_id: Number(id), status: 'IN_PROGRESS' })
            .then((r) => {
              const p = r.data.data
              setMyProgress({
                lesson_id: Number(id),
                lesson_title: lesson?.title,
                completion_percent: p.completion_percent,
                status: p.status,
                completed_at: p.completed_at,
              })
            })
            .catch(() => {})
          historyApi
            .create({ lesson_id: Number(id), duration_seconds: 0, activity_type: 'lesson_view' })
            .catch(() => {})
        }
      })
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, id])

  const markComplete = async () => {
    setSavingProgress(true)
    setProgressMsg('')
    try {
      const res = await progressApi.complete(Number(id))
      const p = res.data.data
      setMyProgress({
        lesson_id: Number(id),
        lesson_title: lesson?.title,
        completion_percent: p.completion_percent,
        status: p.status,
        completed_at: p.completed_at,
      })
      setProgressMsg('Đã ghi nhận: bạn đã hoàn thành bài này ✓')
    } catch (err) {
      setProgressMsg(apiErrorMessage(err, 'Không lưu được tiến độ.'))
    } finally {
      setSavingProgress(false)
    }
  }

  if (loading) return <p className="py-16 text-center text-gray-500 dark:text-gray-400">Đang tải bài học…</p>
  if (error || !lesson) {
    return (
      <div className="text-center py-16">
        <p className="text-red-700 dark:text-red-300">{error || 'Không tìm thấy bài học.'}</p>
        <Link to="/lessons" className="text-red-600 dark:text-red-400 font-medium inline-block mt-3">
          ← Quay lại danh sách bài học
        </Link>
      </div>
    )
  }

  return (
    <div>
      <Link to="/lessons" className="text-sm text-red-600 dark:text-red-400 font-medium">
        ← Tất cả bài học
      </Link>
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50 mt-2">{lesson.title}</h1>
      <p className="text-gray-600 dark:text-gray-300 mt-1">
        {lesson.level} · {lesson.lesson_type || 'Bài học'}
      </p>
      {lesson.description && <p className="mt-3 text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">{lesson.description}</p>}

      {/* Tien do cua ban tren bai nay */}
      <div className="mt-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        {user ? (
          <>
            <div>
              <p className="font-medium text-gray-900 dark:text-gray-50">
                {myProgress?.status === 'COMPLETED'
                  ? '✅ Bạn đã hoàn thành bài này'
                  : myProgress?.status === 'IN_PROGRESS'
                    ? `Đang học — ${myProgress.completion_percent || 0}%`
                    : 'Bạn chưa bắt đầu bài này'}
              </p>
              {myProgress?.completed_at && (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Hoàn thành: {new Date(myProgress.completed_at).toLocaleString('vi-VN')}
                </p>
              )}
              {progressMsg && <p className="text-sm text-green-700 dark:text-green-300 mt-1">{progressMsg}</p>}
            </div>
            {myProgress?.status !== 'COMPLETED' && (
              <button
                onClick={markComplete}
                disabled={savingProgress}
                className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 disabled:opacity-50"
              >
                {savingProgress ? 'Đang lưu…' : '✓ Đánh dấu đã học xong'}
              </button>
            )}
          </>
        ) : (
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <Link to="/login" className="text-red-600 dark:text-red-400 font-medium">
              Đăng nhập
            </Link>{' '}
            để lưu tiến độ học của bài này.
          </p>
        )}
      </div>

      {speechError && <p className="mt-4 text-sm text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">{speechError}</p>}
      <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mt-8 mb-3">Từ vựng trong bài ({words.length})</h2>
      {words.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400">
          Bài này chưa có từ vựng riêng. Hãy xem thêm ở trang{' '}
          <Link to="/vocabulary" className="text-red-600 dark:text-red-400 font-medium">
            Từ vựng
          </Link>{' '}
          hoặc bảng chữ cái ở trang{' '}
          <Link to="/alphabets" className="text-red-600 dark:text-red-400 font-medium">
            Bảng chữ cái
          </Link>
          .
        </p>
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {words.map((w) => (
            <article key={w.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xl font-bold text-gray-900 dark:text-gray-50">{w.japanese}</p>
                  <p className="text-gray-600 dark:text-gray-300">
                    {w.hiragana} · <span className="text-red-700 dark:text-red-300">{w.romaji}</span>
                  </p>
                </div>
                <button
                  onClick={() => setSpeechError(speakWithFeedback(w.hiragana || w.japanese))}
                  className="text-sm px-3 py-1.5 rounded-full bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 font-medium hover:bg-red-100 dark:hover:bg-red-900"
                >
                  🔊 Nghe
                </button>
              </div>
              <p className="mt-2 font-medium">{w.meaning_vi}</p>
              {w.example_jp && (
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  {w.example_jp} — {w.example_vi || ''}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
