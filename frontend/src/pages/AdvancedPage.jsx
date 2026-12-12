import { useEffect, useState } from 'react'
import { apiErrorMessage, grammarApi, kanjiApi, vocabularyApi } from '../services/api'
import { speakWithFeedback } from '../utils/speech'

const LEVELS = ['N4', 'N3', 'N2', 'N1']
const TABS = [
  { key: 'vocabulary', label: 'Từ vựng' },
  { key: 'grammar', label: 'Ngữ pháp' },
  { key: 'kanji', label: 'Kanji' },
]

export default function AdvancedPage() {
  const [level, setLevel] = useState('N4')
  const [tab, setTab] = useState('vocabulary')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [speechError, setSpeechError] = useState('')
  const [q, setQ] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [showRomaji, setShowRomaji] = useState(true)

  useEffect(() => {
    setLoading(true)
    setError('')
    const api = tab === 'vocabulary' ? vocabularyApi : tab === 'grammar' ? grammarApi : kanjiApi
    const params = { level, per_page: 300 }
    if (q) params.q = q
    // Tai het cac trang: moi cap nay co 85+ tu vung, khong de sot muc
    // nao khi danh sach lon hon mot trang.
    const fetchAll = async () => {
      const first = await api.list({ ...params, page: 1 })
      let all = first.data.data || []
      const pages = first.data.meta?.pages || 1
      for (let p = 2; p <= pages; p += 1) {
        const res = await api.list({ ...params, page: p })
        all = all.concat(res.data.data || [])
      }
      return all
    }
    fetchAll()
      .then((all) => setItems(all))
      .catch((err) => setError(apiErrorMessage(err, 'Không tải được nội dung nâng cao.')))
      .finally(() => setLoading(false))
  }, [level, tab, q])

  const speak = (text) => setSpeechError(speakWithFeedback(text))

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">Nâng cao — JLPT N4 đến N1</h1>
      <p className="text-gray-600 dark:text-gray-300 mt-1">
        Học tiếp sau N5: chọn cấp độ rồi học từ vựng, ngữ pháp và Kanji của cấp đó. Bấm nút nghe để
        nghe phát âm.
      </p>

      {/* Chon cap do */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {LEVELS.map((lv) => (
          <button
            key={lv}
            onClick={() => setLevel(lv)}
            className={`px-4 py-2 rounded-full text-sm font-medium ${
              level === lv ? 'bg-red-600 text-white' : 'bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200'
            }`}
          >
            {lv}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-full px-3 py-2">
          <input type="checkbox" checked={showRomaji} onChange={(e) => setShowRomaji(e.target.checked)} />
          Hiện Romaji
        </label>
      </div>

      {/* Tab ky nang + tim kiem trong cap do */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3 py-1.5 rounded-lg text-sm ${
              tab === t.key ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900' : 'bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600'
            }`}
          >
            {t.label}
          </button>
        ))}
        <form
          className="flex gap-2 ml-auto"
          onSubmit={(e) => {
            e.preventDefault()
            setQ(searchInput.trim())
          }}
        >
          <input
            className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-1.5 text-sm"
            placeholder={`Tìm trong ${level}…`}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className="px-3 py-1.5 rounded-lg text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900">
            Tìm
          </button>
        </form>
      </div>

      {speechError && (
        <p className="mt-4 text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2 text-sm">
          {speechError}
        </p>
      )}
      {error && <p className="mt-4 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}
      {loading && <p className="py-12 text-center text-gray-500 dark:text-gray-400">Đang tải nội dung {level}…</p>}

      {!loading && !error && (
        <>
          <p className="mt-5 text-sm text-gray-600 dark:text-gray-300">
            {level} — {TABS.find((t) => t.key === tab)?.label}: {items.length} mục
          </p>

          {tab === 'vocabulary' && (
            <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {items.map((w) => (
                <div key={w.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-2xl font-bold text-gray-900 dark:text-gray-50">{w.japanese}</p>
                      <p className="text-gray-600 dark:text-gray-300">
                        {w.hiragana}
                        {showRomaji && <span className="text-red-700 dark:text-red-300"> · {w.romaji}</span>}
                      </p>
                    </div>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300">{w.level}</span>
                  </div>
                  <p className="mt-2 text-gray-800 dark:text-gray-100">
                    {w.meaning_vi} <span className="text-sm text-gray-500 dark:text-gray-400">({w.word_type})</span>
                  </p>
                  {w.example_jp && (
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 whitespace-pre-line">
                      {w.example_jp}
                      {showRomaji && w.example_romaji && <span className="block">{w.example_romaji}</span>}
                      {w.example_vi && <span className="block">{w.example_vi}</span>}
                    </p>
                  )}
                  <button onClick={() => speak(w.hiragana || w.japanese)} className="mt-3 text-red-600 dark:text-red-400 font-medium text-sm hover:underline">
                    🔊 Nghe
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'grammar' && (
            <div className="mt-3 space-y-3">
              {items.map((g) => (
                <div key={g.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xl font-bold text-gray-900 dark:text-gray-50">
                      {g.grammar_pattern}
                      {showRomaji && g.romaji && <span className="text-base text-red-700 dark:text-red-300 font-medium"> · {g.romaji}</span>}
                    </p>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300">{g.level}</span>
                  </div>
                  <p className="mt-1 text-gray-800 dark:text-gray-100 font-medium">{g.meaning_vi}</p>
                  {g.explanation && <p className="mt-1 text-gray-600 dark:text-gray-300">{g.explanation}</p>}
                  {g.example_jp && (
                    <p className="mt-2 text-gray-700 dark:text-gray-200 whitespace-pre-line">
                      {g.example_jp}
                      {showRomaji && g.example_romaji && <span className="block text-gray-500 dark:text-gray-400">{g.example_romaji}</span>}
                      {g.example_vi && <span className="block text-gray-500 dark:text-gray-400">{g.example_vi}</span>}
                    </p>
                  )}
                  {g.example_jp && (
                    <button onClick={() => speak(g.example_jp)} className="mt-3 text-red-600 dark:text-red-400 font-medium text-sm hover:underline">
                      🔊 Nghe ví dụ
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'kanji' && (
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {items.map((k) => (
                <div key={k.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 text-center">
                  <p className="text-5xl font-bold text-gray-900 dark:text-gray-50">{k.character}</p>
                  <span className="inline-block mt-2 text-xs px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300">{k.level}</span>
                  <p className="mt-2 text-gray-800 dark:text-gray-100 font-medium">{k.meaning_vi}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    On: {k.onyomi || '—'}
                    {showRomaji && k.onyomi_romaji && (
                      <span className="text-red-700 dark:text-red-300"> ({k.onyomi_romaji})</span>
                    )}{' '}
                    · Kun: {k.kunyomi || '—'}
                    {showRomaji && k.kunyomi_romaji && (
                      <span className="text-red-700 dark:text-red-300"> ({k.kunyomi_romaji})</span>
                    )}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{k.stroke_count} nét</p>
                  {k.example && (
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                      {k.example}
                      {showRomaji && k.example_romaji && (
                        <span className="block text-gray-500 dark:text-gray-400">{k.example_romaji}</span>
                      )}
                    </p>
                  )}
                  {k.example && (
                    <button onClick={() => speak(k.example)} className="mt-3 text-red-600 dark:text-red-400 font-medium text-sm hover:underline">
                      🔊 Nghe ví dụ
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {items.length === 0 && <p className="py-8 text-center text-gray-500 dark:text-gray-400">Không có nội dung nào khớp tìm kiếm.</p>}
        </>
      )}
    </div>
  )
}
