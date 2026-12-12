import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiErrorMessage, examApi } from '../services/api'
import ExamResult from '../components/ExamResult'

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function ExamTakePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [exam, setExam] = useState(null)
  const [attemptId, setAttemptId] = useState(null)
  const [answers, setAnswers] = useState({}) // question_id -> selected_option_id
  const [current, setCurrent] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)
  const submittedRef = useRef(false)

  // Tai de + bat dau luot thi.
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await examApi.get(id)
        const examData = res.data.data
        if (cancelled) return
        setExam(examData)
        setSecondsLeft((examData.duration_minutes || 30) * 60)
        const start = await examApi.start(id)
        if (cancelled) return
        setAttemptId(start.data.data.id)
      } catch (err) {
        if (!cancelled) setError(apiErrorMessage(err, 'Không tải được đề thi.'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [id])

  const submit = useCallback(async () => {
    if (submittedRef.current || !attemptId || !exam) return
    submittedRef.current = true
    setSubmitting(true)
    try {
      const payload = {
        attempt_id: attemptId,
        answers: exam.questions.map((q) => ({
          question_id: q.id,
          selected_option_id: answers[q.id] ?? null,
        })),
      }
      const res = await examApi.submit(id, payload)
      setResult(res.data.data)
    } catch (err) {
      submittedRef.current = false
      setError(apiErrorMessage(err, 'Không nộp được bài. Bạn có thể thử nộp lại.'))
    } finally {
      setSubmitting(false)
    }
  }, [attemptId, exam, answers, id])

  // Dem nguoc: het gio tu dong nop bai.
  useEffect(() => {
    if (secondsLeft === null || result) return
    if (secondsLeft <= 0) {
      submit()
      return
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [secondsLeft, result, submit])

  if (loading) return <p className="py-12 text-center text-gray-500 dark:text-gray-400">Đang tải đề thi…</p>
  if (error && !exam) {
    return (
      <div className="text-center py-16">
        <p className="text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2 inline-block">{error}</p>
        <p className="mt-4">
          <Link to="/exams" className="text-red-600 dark:text-red-400 font-medium hover:underline">
            ← Quay lại danh sách đề thi
          </Link>
        </p>
      </div>
    )
  }

  // Man hinh ket qua sau khi nop.
  if (result) {
    return (
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">Kết quả: {exam.title}</h1>
        <div className="mt-5">
          <ExamResult result={result} />
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/exams" className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700">
            ← Danh sách đề thi
          </Link>
          <Link to="/exams/history" className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800">
            Xem lịch sử làm bài
          </Link>
        </div>
      </div>
    )
  }

  const questions = exam?.questions || []
  const q = questions[current]
  const answeredCount = Object.keys(answers).length

  const confirmSubmit = () => {
    const unanswered = questions.length - answeredCount
    if (unanswered > 0) {
      if (!window.confirm(`Bạn còn ${unanswered} câu chưa trả lời. Vẫn nộp bài?`)) return
    } else if (!window.confirm('Bạn đã trả lời hết các câu. Nộp bài ngay?')) {
      return
    }
    submit()
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-gray-50">{exam.title}</h1>
        <span
          className={`px-4 py-2 rounded-full font-bold ${
            secondsLeft !== null && secondsLeft <= 300
              ? 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100'
          }`}
        >
          ⏱ Còn lại: {secondsLeft !== null ? formatTime(secondsLeft) : '…'}
        </span>
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
        Câu {current + 1} / {questions.length} · Đã trả lời {answeredCount} câu · Hết giờ sẽ tự động nộp bài.
      </p>
      {error && <p className="mt-3 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}

      {q && (
        <article key={q.id} className="mt-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
          <p className="text-lg md:text-xl font-bold text-gray-900 dark:text-gray-50">{q.question_text}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {q.question_type === 'vocab' && 'Từ vựng'}
            {q.question_type === 'grammar' && 'Ngữ pháp'}
            {q.question_type === 'kanji' && 'Kanji'}
            {q.question_type === 'alphabet' && 'Bảng chữ cái'}
          </p>
          <div className="mt-4 space-y-2">
            {q.options.map((o) => {
              const selected = answers[q.id] === o.id
              return (
                <button
                  key={o.id}
                  onClick={() => setAnswers((a) => ({ ...a, [q.id]: o.id }))}
                  className={`w-full text-left px-4 py-3 rounded-xl border ${
                    selected
                      ? 'border-red-600 bg-red-50 dark:bg-red-950 font-medium text-red-900 dark:text-red-100'
                      : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:border-red-400'
                  }`}
                >
                  {o.option_text}
                </button>
              )
            })}
          </div>
        </article>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <button
          disabled={current <= 0}
          onClick={() => setCurrent((c) => c - 1)}
          className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 disabled:opacity-50"
        >
          ← Câu trước
        </button>
        <div className="flex flex-wrap gap-2 justify-center">
          {questions.map((qq, i) => (
            <button
              key={qq.id}
              onClick={() => setCurrent(i)}
              className={`w-9 h-9 rounded-lg text-sm font-medium ${
                i === current
                  ? 'bg-red-600 text-white'
                  : answers[qq.id]
                    ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 border border-green-300 dark:border-green-700'
                    : 'bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600'
              }`}
              title={`Câu ${i + 1}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
        {current < questions.length - 1 ? (
          <button
            onClick={() => setCurrent((c) => c + 1)}
            className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700"
          >
            Câu tiếp →
          </button>
        ) : (
          <button
            onClick={confirmSubmit}
            disabled={submitting}
            className="px-5 py-2 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 disabled:opacity-50"
          >
            {submitting ? 'Đang nộp…' : 'Nộp bài'}
          </button>
        )}
      </div>
      <p className="mt-4 text-center">
        <button onClick={() => navigate('/exams')} className="text-sm text-gray-500 dark:text-gray-400 hover:underline">
          Thoát (lượt thi đang làm sẽ được giữ lại, bạn có thể vào làm tiếp)
        </button>
      </p>
    </div>
  )
}
