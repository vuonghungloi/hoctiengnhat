import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiErrorMessage, lessonApi, progressApi, vocabularyApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import Flashcard from '../components/Flashcard'
import { speakWithFeedback } from '../utils/speech'

const WORD_TYPES = ['danh từ', 'động từ', 'tính từ', 'số đếm', 'câu chào']

export default function VocabularyPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [lessons, setLessons] = useState([])
  const [words, setWords] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [speechError, setSpeechError] = useState('')
  const [q, setQ] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [lessonId, setLessonId] = useState('')
  const [wordType, setWordType] = useState('')
  const [page, setPage] = useState(1)
  const [mode, setMode] = useState('list') // list | flashcard
  const [cardIndex, setCardIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [showRomaji, setShowRomaji] = useState(true)
  const [favoriteIds, setFavoriteIds] = useState(new Set())
  const [favError, setFavError] = useState('')

  // Tai danh sach id tu yeu thich cua nguoi dang dang nhap (neu co).
  useEffect(() => {
    if (!user) {
      setFavoriteIds(new Set())
      return
    }
    progressApi
      .favorites({ per_page: 100 })
      .then((res) => setFavoriteIds(new Set((res.data.data || []).map((f) => f.vocabulary_id))))
      .catch(() => {})
  }, [user])

  const toggleFavorite = async (word) => {
    if (!user) {
      navigate('/login')
      return
    }
    setFavError('')
    const isFav = favoriteIds.has(word.id)
    try {
      if (isFav) {
        await progressApi.removeFavorite(word.id)
        setFavoriteIds((prev) => {
          const next = new Set(prev)
          next.delete(word.id)
          return next
        })
      } else {
        await progressApi.addFavorite(word.id)
        setFavoriteIds((prev) => new Set(prev).add(word.id))
      }
    } catch (err) {
      // 409: tu da duoc luu o tab/phien khac -> dong bo lai trang thai.
      if (err?.response?.status === 409) {
        setFavoriteIds((prev) => new Set(prev).add(word.id))
      } else {
        setFavError(apiErrorMessage(err, 'Không lưu được từ yêu thích.'))
      }
    }
  }

  const heartButton = (word, extraClass = '') => (
    <button
      onClick={() => toggleFavorite(word)}
      title={user ? (favoriteIds.has(word.id) ? 'Bỏ khỏi yêu thích' : 'Lưu vào yêu thích') : 'Đăng nhập để lưu từ yêu thích'}
      className={`font-medium hover:underline ${favoriteIds.has(word.id) ? 'text-red-600 dark:text-red-400' : 'text-gray-400 dark:text-gray-500 hover:text-red-600 dark:hover:text-red-400'} ${extraClass}`}
    >
      {favoriteIds.has(word.id) ? '❤️ Đã lưu' : '🤍 Yêu thích'}
    </button>
  )

  useEffect(() => {
    lessonApi.list({ per_page: 100 }).then((res) => setLessons(res.data.data || [])).catch(() => {})
  }, [])

  const fetchWords = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = { page, per_page: 20, level: 'N5' }
      if (q) params.q = q
      if (lessonId) params.lesson_id = lessonId
      if (wordType) params.word_type = wordType
      const res = await vocabularyApi.list(params)
      setWords(res.data.data || [])
      setMeta(res.data.meta || null)
    } catch (err) {
      setError(apiErrorMessage(err, 'Không tải được từ vựng.'))
    } finally {
      setLoading(false)
    }
  }, [q, lessonId, wordType, page])

  useEffect(() => {
    fetchWords()
  }, [fetchWords])

  const applySearch = (e) => {
    e.preventDefault()
    setPage(1)
    setCardIndex(0)
    setFlipped(false)
    setQ(searchInput.trim())
  }

  // Danh sach tu dung cho flashcard: lay theo bo loc hien tai (toi da 100 tu).
  const [deck, setDeck] = useState([])
  useEffect(() => {
    if (mode !== 'flashcard') return
    const params = { per_page: 100, level: 'N5' }
    if (q) params.q = q
    if (lessonId) params.lesson_id = lessonId
    if (wordType) params.word_type = wordType
    vocabularyApi
      .list(params)
      .then((res) => {
        setDeck(res.data.data || [])
        setCardIndex(0)
        setFlipped(false)
      })
      .catch(() => setDeck([]))
  }, [mode, q, lessonId, wordType])

  const currentCard = deck[cardIndex]
  const nextCard = () => {
    setFlipped(false)
    setCardIndex((i) => (deck.length ? (i + 1) % deck.length : 0))
  }
  const prevCard = () => {
    setFlipped(false)
    setCardIndex((i) => (deck.length ? (i - 1 + deck.length) % deck.length : 0))
  }
  const shuffleDeck = () => {
    setDeck((d) => [...d].sort(() => Math.random() - 0.5))
    setCardIndex(0)
    setFlipped(false)
  }

  const lessonName = useMemo(() => {
    const map = Object.fromEntries(lessons.map((l) => [l.id, l.title]))
    return (id) => map[id] || '—'
  }, [lessons])

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">Từ vựng N5</h1>
      <p className="text-gray-600 dark:text-gray-300 mt-1">Tìm từ theo tiếng Nhật, Hiragana, Romaji hoặc nghĩa tiếng Việt.</p>

      {/* Tim kiem + loc */}
      <form onSubmit={applySearch} className="mt-5 flex flex-col md:flex-row gap-2">
        <input
          className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
          placeholder="Tìm từ… vd: 学生, gakusei, học sinh"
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
          value={wordType}
          onChange={(e) => {
            setWordType(e.target.value)
            setPage(1)
          }}
        >
          <option value="">Tất cả loại từ</option>
          {WORD_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <button type="submit" className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700">
          Tìm
        </button>
      </form>

      {/* Che do xem + Romaji */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setMode('list')}
          className={`px-4 py-2 rounded-full text-sm font-medium ${mode === 'list' ? 'bg-red-600 text-white' : 'bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600'}`}
        >
          📋 Danh sách
        </button>
        <button
          onClick={() => setMode('flashcard')}
          className={`px-4 py-2 rounded-full text-sm font-medium ${mode === 'flashcard' ? 'bg-red-600 text-white' : 'bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600'}`}
        >
          🃏 Flashcard
        </button>
        <label className="ml-auto flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-full px-3 py-2">
          <input type="checkbox" checked={showRomaji} onChange={(e) => setShowRomaji(e.target.checked)} />
          Hiện Romaji
        </label>
      </div>

      {error && <p className="mt-4 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}
      {speechError && <p className="mt-4 text-sm text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">{speechError}</p>}
      {favError && <p className="mt-4 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{favError}</p>}

      {mode === 'flashcard' ? (
        <div className="mt-6 max-w-xl mx-auto">
          {deck.length === 0 ? (
            <p className="py-12 text-center text-gray-500 dark:text-gray-400">Không có từ nào phù hợp với bộ lọc.</p>
          ) : (
            <>
              <Flashcard word={currentCard} flipped={flipped} onFlip={() => setFlipped((f) => !f)} showRomaji={showRomaji} />
              <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-4">
                Thẻ {cardIndex + 1} / {deck.length}
              </p>
              <div className="flex justify-center gap-2 mt-3">
                <button onClick={prevCard} className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800">
                  ← Trước
                </button>
                <button onClick={shuffleDeck} className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800">
                  🔀 Xáo trộn
                </button>
                <button onClick={nextCard} className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700">
                  Tiếp →
                </button>
              </div>
              <div className="flex justify-center mt-3">{currentCard && heartButton(currentCard)}</div>
            </>
          )}
        </div>
      ) : (
        <>
          {loading && <p className="py-12 text-center text-gray-500 dark:text-gray-400">Đang tải từ vựng…</p>}
          {!loading && (
            <>
              <p className="mt-5 text-sm text-gray-600 dark:text-gray-300">
                {meta ? `${meta.total} từ` : `${words.length} từ`}
                {q && (
                  <>
                    {' '}
                    cho “<b>{q}</b>”
                  </>
                )}
              </p>
              <div className="mt-3 space-y-3">
                {words.map((w) => (
                  <article key={w.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 md:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-2xl font-bold text-gray-900 dark:text-gray-50">{w.japanese}</p>
                        <p className="text-gray-600 dark:text-gray-300">
                          {w.hiragana} {showRomaji && <span className="text-red-700 dark:text-red-300">· {w.romaji}</span>}
                        </p>
                      </div>
                      <span className="text-xs px-2 py-1 rounded-full bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 font-medium">
                        {w.word_type || 'từ vựng'}
                      </span>
                    </div>
                    <p className="mt-2 font-medium text-gray-900 dark:text-gray-50">Nghĩa: {w.meaning_vi}</p>
                    {w.example_jp && (
                      <div className="mt-2 text-sm text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 rounded-xl p-3">
                        <p>{w.example_jp}</p>
                        {showRomaji && w.example_romaji && <p>{w.example_romaji}</p>}
                        {w.example_vi && <p className="text-gray-800 dark:text-gray-100">{w.example_vi}</p>}
                      </div>
                    )}
                    <div className="mt-2 flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
                      <span>Bài: {lessonName(w.lesson_id)}</span>
                      <button onClick={() => setSpeechError(speakWithFeedback(w.hiragana || w.japanese))} className="text-red-600 dark:text-red-400 font-medium hover:underline">
                        🔊 Nghe
                      </button>
                      {heartButton(w)}
                    </div>
                  </article>
                ))}
              </div>
              {words.length === 0 && <p className="py-8 text-center text-gray-500 dark:text-gray-400">Không tìm thấy từ nào.</p>}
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
        </>
      )}
    </div>
  )
}
