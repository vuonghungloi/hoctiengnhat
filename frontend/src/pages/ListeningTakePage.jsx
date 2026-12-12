import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiErrorMessage, listeningApi } from '../services/api'
import {
  SPEECH_NO_JAPANESE_VOICE_MESSAGE,
  japaneseVoiceAvailable,
  pauseSpeech,
  playListening,
  resumeSpeech,
  speechSupported,
  stopSpeech,
} from '../utils/speech'

const SPEEDS = [0.7, 1.0]

export default function ListeningTakePage() {
  const { id } = useParams()
  const [exercise, setExercise] = useState(null)
  const [answers, setAnswers] = useState({}) // question_id -> selected_option_id
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)
  const [speed, setSpeed] = useState(0.7)
  const [playing, setPlaying] = useState(false)
  const [speechWarning, setSpeechWarning] = useState('')
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    let cancelled = false
    listeningApi
      .get(id)
      .then((res) => {
        if (!cancelled) setExercise(res.data.data)
      })
      .catch((err) => {
        if (!cancelled) setError(apiErrorMessage(err, 'Không tải được bài luyện nghe.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
      stopSpeech()
    }
  }, [id])

  // Trang thai nut dieu khien bang callback onEnd/onError cua speech.js,
  // KHONG poll speechSynthesis.speaking: trong cua so ~90ms cho sau
  // cancel() (chua speak) speaking=false, poll se tat nham trang thai
  // dang phat va khoa nut Tam dung/Dung du am thanh van dang chay (QA-05).

  const play = (rate) => {
    if (!exercise?.audio_text) return
    const resetPlayback = () => {
      setPlaying(false)
      setPaused(false)
    }
    if (
      !playListening(exercise.audio_text, {
        rate: rate ?? speed,
        onEnd: resetPlayback,
        onError: resetPlayback,
      })
    ) {
      setError('Trình duyệt của bạn không hỗ trợ phát âm (Web Speech API). Hãy thử Chrome hoặc Edge.')
      return
    }
    // Van thu doc ke ca khi chua co giong Nhat, nhung bao nguoi dung
    // biet cach kiem tra/cai giong tren Windows neu khong nghe thay gi.
    setSpeechWarning(
      japaneseVoiceAvailable() === false ? SPEECH_NO_JAPANESE_VOICE_MESSAGE : '',
    )
    setPlaying(true)
    setPaused(false)
  }

  const togglePause = () => {
    if (paused) {
      resumeSpeech()
      setPaused(false)
      setPlaying(true)
    } else {
      pauseSpeech()
      setPaused(true)
      setPlaying(false)
    }
  }

  const stop = () => {
    stopSpeech()
    setPlaying(false)
    setPaused(false)
  }

  const submit = async () => {
    if (!exercise) return
    setSubmitting(true)
    setError('')
    try {
      const payload = {
        answers: exercise.questions.map((q) => ({
          question_id: q.id,
          selected_option_id: answers[q.id] ?? null,
        })),
      }
      const res = await listeningApi.submit(id, payload)
      setResult(res.data.data)
      stop()
    } catch (err) {
      setError(apiErrorMessage(err, 'Không nộp được bài. Bạn có thể thử nộp lại.'))
    } finally {
      setSubmitting(false)
    }
  }

  const confirmSubmit = () => {
    const unanswered = exercise.questions.length - Object.keys(answers).length
    if (unanswered > 0) {
      if (!window.confirm(`Bạn còn ${unanswered} câu chưa trả lời. Vẫn nộp bài?`)) return
    } else if (!window.confirm('Bạn đã trả lời hết các câu. Nộp bài ngay?')) {
      return
    }
    submit()
  }

  if (loading) return <p className="py-12 text-center text-gray-500 dark:text-gray-400">Đang tải bài luyện nghe…</p>
  if (error && !exercise) {
    return (
      <div className="text-center py-16">
        <p className="text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2 inline-block">{error}</p>
        <p className="mt-4">
          <Link to="/listening" className="text-red-600 dark:text-red-400 font-medium hover:underline">
            ← Quay lại danh sách luyện nghe
          </Link>
        </p>
      </div>
    )
  }

  const questions = exercise?.questions || []
  const answeredCount = Object.keys(answers).length

  // Man hinh ket qua sau khi nop: diem + tung cau + transcript vua mo khoa.
  if (result) {
    const resultByQ = {}
    for (const r of result.results || []) resultByQ[r.question_id] = r
    return (
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">Kết quả: {exercise.title}</h1>
        <div className="mt-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5 text-center">
          <p className="text-5xl font-bold text-red-700 dark:text-red-300">{result.score}</p>
          <p className="text-gray-600 dark:text-gray-300 mt-1">
            Đúng {result.correct}/{result.total} câu · Nộp lúc{' '}
            {new Date(result.submitted_at).toLocaleString('vi-VN')}
          </p>
        </div>

        <div className="mt-5 space-y-3">
          {questions.map((q, i) => {
            const r = resultByQ[q.id]
            return (
              <article key={q.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
                <p className="font-bold text-gray-900 dark:text-gray-50">
                  Câu {i + 1}. {q.question_text}{' '}
                  <span className={r?.is_correct ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}>
                    {r?.is_correct ? '✓ Đúng' : '✗ Sai'}
                  </span>
                </p>
                <ul className="mt-3 space-y-1 text-sm">
                  {q.options.map((o) => (
                    <li
                      key={o.id}
                      className={`px-3 py-2 rounded-lg ${
                        o.id === r?.correct_option_id
                          ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 font-medium'
                          : o.id === r?.selected_option_id
                            ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
                            : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200'
                      }`}
                    >
                      {o.option_text}
                      {o.id === r?.correct_option_id && ' ✓ Đáp án đúng'}
                      {o.id === r?.selected_option_id && o.id !== r?.correct_option_id && ' — bạn đã chọn'}
                    </li>
                  ))}
                </ul>
                {r?.explanation && <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">Giải thích: {r.explanation}</p>}
              </article>
            )
          })}
        </div>

        {/* Transcript chi mo khoa SAU KHI nop bai. */}
        <section className="mt-6 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-2xl p-5">
          <h2 className="text-lg font-bold text-gray-900 dark:text-gray-50">📝 Bản ghi (transcript) — giờ bạn được xem</h2>
          <p className="mt-3 text-xl leading-relaxed text-gray-900 dark:text-gray-50">{result.transcript_jp}</p>
          {result.transcript_romaji && <p className="mt-2 text-gray-700 dark:text-gray-200">{result.transcript_romaji}</p>}
          {result.translation_vi && <p className="mt-2 text-gray-700 dark:text-gray-200">{result.translation_vi}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              onClick={() => play(speed)}
              className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700"
            >
              🔊 Nghe lại với transcript
            </button>
            <button
              onClick={togglePause}
              disabled={!playing && !paused}
              className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 disabled:opacity-50"
            >
              {paused ? '▶ Tiếp tục' : '⏸ Tạm dừng'}
            </button>
            <button
              onClick={stop}
              disabled={!playing && !paused}
              className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 disabled:opacity-50"
            >
              ⏹ Dừng
            </button>
            <span className="text-sm text-gray-500 dark:text-gray-400">{playing ? 'Đang phát…' : paused ? 'Đã tạm dừng' : ''}</span>
          </div>
        </section>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/listening" className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700">
            ← Danh sách luyện nghe
          </Link>
          <Link to="/listening/history" className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800">
            Xem lịch sử luyện nghe
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">{exercise.title}</h1>
      {exercise.description && <p className="text-gray-600 dark:text-gray-300 mt-1">{exercise.description}</p>}
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
        {questions.length} câu hỏi nghe hiểu · Đã trả lời {answeredCount} câu · Bản ghi sẽ chỉ hiện sau khi nộp bài.
      </p>
      {error && <p className="mt-3 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}

      {/* Dieu khien phat am */}
      <section className="mt-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
        <h2 className="font-bold text-gray-900 dark:text-gray-50">🎧 Nghe đoạn hội thoại</h2>
        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
          Bấm phát để nghe. Nghe chậm (0.7×) mặc định cho người mới học; có thể nghe lại nhiều lần,
          tạm dừng rồi nghe tiếp.
        </p>
        {!speechSupported() && (
          <p className="mt-2 text-sm text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
            Trình duyệt này không hỗ trợ Web Speech API. Hãy mở bằng Chrome hoặc Edge để nghe được.
          </p>
        )}
        {speechWarning && (
          <p className="mt-2 text-sm text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
            {speechWarning}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            onClick={() => play(speed)}
            className="px-5 py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700"
          >
            ▶ Phát
          </button>
          <button
            onClick={togglePause}
            disabled={!playing && !paused}
            className="px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 disabled:opacity-50"
          >
            {paused ? '▶ Tiếp tục' : '⏸ Tạm dừng'}
          </button>
          <button
            onClick={stop}
            disabled={!playing && !paused}
            className="px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 disabled:opacity-50"
          >
            ⏹ Dừng
          </button>
          <button
            onClick={() => play(speed)}
            className="px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900"
          >
            🔁 Nghe lại
          </button>
          <span className="ml-1 text-sm text-gray-700 dark:text-gray-200">Tốc độ:</span>
          {SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              className={`px-3 py-2 rounded-lg text-sm font-medium ${
                speed === s ? 'bg-red-600 text-white' : 'bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600'
              }`}
            >
              {s}×
            </button>
          ))}
          <span className="text-sm text-gray-500 dark:text-gray-400">{playing ? 'Đang phát…' : paused ? 'Đã tạm dừng' : ''}</span>
        </div>
      </section>

      {/* Cau hoi (khong kem transcript) */}
      <div className="mt-5 space-y-4">
        {questions.map((q, i) => (
          <article key={q.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
            <p className="text-lg font-bold text-gray-900 dark:text-gray-50">
              Câu {i + 1}. {q.question_text}
            </p>
            <div className="mt-3 space-y-2">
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
        ))}
        {questions.length === 0 && <p className="py-8 text-center text-gray-500 dark:text-gray-400">Bài nghe này chưa có câu hỏi nào.</p>}
      </div>

      {questions.length > 0 && (
        <div className="mt-6 flex justify-end">
          <button
            onClick={confirmSubmit}
            disabled={submitting}
            className="px-6 py-3 rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 disabled:opacity-50"
          >
            {submitting ? 'Đang nộp…' : 'Nộp bài'}
          </button>
        </div>
      )}
      <p className="mt-4 text-center">
        <Link to="/listening" className="text-sm text-gray-500 dark:text-gray-400 hover:underline">
          ← Quay lại danh sách luyện nghe
        </Link>
      </p>
    </div>
  )
}
