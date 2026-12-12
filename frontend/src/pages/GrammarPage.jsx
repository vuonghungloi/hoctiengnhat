import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiErrorMessage, grammarApi, lessonApi } from '../services/api'
import { speakWithFeedback } from '../utils/speech'

export default function GrammarPage() {
  const [lessons, setLessons] = useState([])
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [speechError, setSpeechError] = useState('')
  const [q, setQ] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [lessonId, setLessonId] = useState('')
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
      const res = await grammarApi.list(params)
      setItems(res.data.data || [])
      setMeta(res.data.meta || null)
    } catch (err) {
      setError(apiErrorMessage(err, 'Không tải được ngữ pháp.'))
    } finally {
      setLoading(false)
    }
  }, [q, lessonId, page])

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
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">Ngữ pháp N5</h1>
      <p className="text-gray-600 dark:text-gray-300 mt-1">
        Các mẫu câu cơ bản: cấu trúc, giải thích bằng tiếng Việt và ví dụ minh họa.
      </p>

      {/* Tim kiem + loc */}
      <form onSubmit={applySearch} className="mt-5 flex flex-col md:flex-row gap-2">
        <input
          className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
          placeholder="Tìm mẫu câu… vd: たいです, suki, thích"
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
        <button type="submit" className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700">
          Tìm
        </button>
      </form>

      <div className="mt-4 flex justify-end">
        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-full px-3 py-2">
          <input type="checkbox" checked={showRomaji} onChange={(e) => setShowRomaji(e.target.checked)} />
          Hiện Romaji
        </label>
      </div>

      {error && <p className="mt-4 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}
      {speechError && <p className="mt-4 text-sm text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">{speechError}</p>}

      {loading && <p className="py-12 text-center text-gray-500 dark:text-gray-400">Đang tải ngữ pháp…</p>}
      {!loading && (
        <>
          <p className="mt-5 text-sm text-gray-600 dark:text-gray-300">
            {meta ? `${meta.total} mẫu câu` : `${items.length} mẫu câu`}
            {q && (
              <>
                {' '}
                cho “<b>{q}</b>”
              </>
            )}
          </p>
          <div className="mt-3 space-y-3">
            {items.map((g) => (
              <article key={g.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 md:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-50">{g.grammar_pattern}</p>
                    {showRomaji && g.romaji && <p className="text-red-700 dark:text-red-300">{g.romaji}</p>}
                  </div>
                  <span className="text-xs px-2 py-1 rounded-full bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 font-medium">ngữ pháp</span>
                </div>
                <p className="mt-2 font-medium text-gray-900 dark:text-gray-50">{g.meaning_vi}</p>
                {g.explanation && <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{g.explanation}</p>}
                {g.example_jp && (
                  <div className="mt-2 text-sm text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 rounded-xl p-3">
                    <p className="whitespace-pre-line">{g.example_jp}</p>
                    {showRomaji && g.example_romaji && <p className="whitespace-pre-line">{g.example_romaji}</p>}
                    {g.example_vi && <p className="text-gray-800 dark:text-gray-100 whitespace-pre-line">{g.example_vi}</p>}
                  </div>
                )}
                <div className="mt-2 flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
                  <span>Bài: {lessonName(g.lesson_id)}</span>
                  {g.example_jp && (
                    <button onClick={() => setSpeechError(speakWithFeedback(g.example_jp))} className="text-red-600 dark:text-red-400 font-medium hover:underline">
                      🔊 Nghe ví dụ
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
          {items.length === 0 && <p className="py-8 text-center text-gray-500 dark:text-gray-400">Không tìm thấy mẫu ngữ pháp nào.</p>}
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
