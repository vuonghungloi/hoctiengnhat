import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiErrorMessage, kanjiApi, lessonApi } from '../services/api'
import { speakWithFeedback } from '../utils/speech'

const STROKE_RANGES = [
  { key: '', label: 'Mọi số nét', min: '', max: '' },
  { key: '1-3', label: '1–3 nét', min: 1, max: 3 },
  { key: '4-6', label: '4–6 nét', min: 4, max: 6 },
  { key: '7-9', label: '7–9 nét', min: 7, max: 9 },
  { key: '10+', label: '10 nét trở lên', min: 10, max: '' },
]

export default function KanjiPage() {
  const [lessons, setLessons] = useState([])
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [speechError, setSpeechError] = useState('')
  const [q, setQ] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [lessonId, setLessonId] = useState('')
  const [strokeRange, setStrokeRange] = useState('')
  const [page, setPage] = useState(1)
  const [showRomaji, setShowRomaji] = useState(true)

  useEffect(() => {
    lessonApi.list({ per_page: 100 }).then((res) => setLessons(res.data.data || [])).catch(() => {})
  }, [])

  const fetchItems = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = { page, per_page: 20, level: 'N5' }
      if (q) params.q = q
      if (lessonId) params.lesson_id = lessonId
      const range = STROKE_RANGES.find((r) => r.key === strokeRange)
      if (range) {
        if (range.min !== '') params.min_strokes = range.min
        if (range.max !== '') params.max_strokes = range.max
      }
      const res = await kanjiApi.list(params)
      setItems(res.data.data || [])
      setMeta(res.data.meta || null)
    } catch (err) {
      setError(apiErrorMessage(err, 'Không tải được Kanji.'))
    } finally {
      setLoading(false)
    }
  }, [q, lessonId, strokeRange, page])

  useEffect(() => {
    fetchItems()
  }, [fetchItems])

  const applySearch = (e) => {
    e.preventDefault()
    setPage(1)
    setQ(searchInput.trim())
  }

  const lessonName = useMemo(() => {
    const map = Object.fromEntries(lessons.map((l) => [l.id, l.title]))
    return (id) => map[id] || '—'
  }, [lessons])

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">Kanji N5</h1>
      <p className="text-gray-600 dark:text-gray-300 mt-1">
        Hán tự cơ bản: nghĩa tiếng Việt, âm On, âm Kun, số nét và ví dụ.
      </p>

      {/* Tim kiem + loc */}
      <form onSubmit={applySearch} className="mt-5 flex flex-col md:flex-row gap-2">
        <input
          className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
          placeholder="Tìm Kanji… vd: 日, mặt trời, ニチ"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <select
          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900"
          value={lessonId}
          onChange={(e) => {
            setLessonId(e.target.value)
            setPage(1)
          }}
        >
          <option value="">Tất cả bài học</option>
          {lessons.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title}
            </option>
          ))}
        </select>
        <select
          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900"
          value={strokeRange}
          onChange={(e) => {
            setStrokeRange(e.target.value)
            setPage(1)
          }}
        >
          {STROKE_RANGES.map((r) => (
            <option key={r.key} value={r.key}>
              {r.label}
            </option>
          ))}
        </select>
        <button type="submit" className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700">
          Tìm
        </button>
        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2">
          <input type="checkbox" checked={showRomaji} onChange={(e) => setShowRomaji(e.target.checked)} />
          Hiện Romaji
        </label>
      </form>

      {error && <p className="mt-4 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}
      {speechError && <p className="mt-4 text-sm text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">{speechError}</p>}

      {loading && <p className="py-12 text-center text-gray-500 dark:text-gray-400">Đang tải Kanji…</p>}
      {!loading && (
        <>
          <p className="mt-5 text-sm text-gray-600 dark:text-gray-300">
            {meta ? `${meta.total} chữ Kanji` : `${items.length} chữ Kanji`}
            {q && (
              <>
                {' '}
                cho “<b>{q}</b>”
              </>
            )}
          </p>
          <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((k) => (
              <article key={k.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-5xl font-bold text-gray-900 dark:text-gray-50">{k.character}</p>
                  <span className="text-xs px-2 py-1 rounded-full bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 font-medium whitespace-nowrap">
                    {k.stroke_count} nét
                  </span>
                </div>
                <p className="mt-3 font-medium text-gray-900 dark:text-gray-50">{k.meaning_vi}</p>
                <dl className="mt-2 text-sm text-gray-600 dark:text-gray-300 space-y-1">
                  <div className="flex gap-2">
                    <dt className="w-14 shrink-0 font-medium text-gray-800 dark:text-gray-100">Âm On</dt>
                    <dd>
                      {k.onyomi || '—'}
                      {showRomaji && k.onyomi_romaji && (
                        <span className="text-red-700 dark:text-red-300"> ({k.onyomi_romaji})</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-14 shrink-0 font-medium text-gray-800 dark:text-gray-100">Âm Kun</dt>
                    <dd>
                      {k.kunyomi || '—'}
                      {showRomaji && k.kunyomi_romaji && (
                        <span className="text-red-700 dark:text-red-300"> ({k.kunyomi_romaji})</span>
                      )}
                    </dd>
                  </div>
                </dl>
                {k.example && (
                  <p className="mt-3 text-sm text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 rounded-xl p-3">
                    {k.example}
                    {showRomaji && k.example_romaji && (
                      <span className="block text-gray-500 dark:text-gray-400">{k.example_romaji}</span>
                    )}
                  </p>
                )}
                <div className="mt-3 flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
                  <span>Bài: {lessonName(k.lesson_id)}</span>
                  {k.example && (
                    <button onClick={() => setSpeechError(speakWithFeedback(k.example))} className="text-red-600 dark:text-red-400 font-medium hover:underline">
                      🔊 Nghe ví dụ
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
          {items.length === 0 && <p className="py-8 text-center text-gray-500 dark:text-gray-400">Không tìm thấy chữ Kanji nào.</p>}
          {meta && meta.pages > 1 && (
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 disabled:opacity-50"
              >
                ← Trước
              </button>
              <span className="text-sm text-gray-600 dark:text-gray-300">
                Trang {meta.page} / {meta.pages}
              </span>
              <button
                disabled={page >= meta.pages}
                onClick={() => setPage((p) => p + 1)}
                className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 disabled:opacity-50"
              >
                Sau →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
