import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiErrorMessage, progressApi } from '../services/api'
import Flashcard from '../components/Flashcard'
import { speakWithFeedback } from '../utils/speech'

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [speechError, setSpeechError] = useState('')
  const [notice, setNotice] = useState('')
  const [page, setPage] = useState(1)
  const [mode, setMode] = useState('list') // list | flashcard
  const [cardIndex, setCardIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [showRomaji, setShowRomaji] = useState(true)

  const fetchFavorites = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await progressApi.favorites({ page, per_page: 20 })
      setFavorites(res.data.data || [])
      setMeta(res.data.meta || null)
    } catch (err) {
      setError(apiErrorMessage(err, 'Không tải được từ yêu thích.'))
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => {
    fetchFavorites()
  }, [fetchFavorites])

  const words = favorites.map((f) => f.word).filter(Boolean)

  const removeFavorite = async (vocabularyId) => {
    setNotice('')
    try {
      await progressApi.removeFavorite(vocabularyId)
      setFavorites((list) => list.filter((f) => f.vocabulary_id !== vocabularyId))
      setNotice('Đã bỏ từ khỏi danh sách yêu thích.')
      if (cardIndex >= words.length - 1) setCardIndex(0)
      setFlipped(false)
    } catch (err) {
      setError(apiErrorMessage(err, 'Không bỏ được từ khỏi danh sách.'))
    }
  }

  const currentCard = words[cardIndex]
  const nextCard = () => {
    setFlipped(false)
    setCardIndex((i) => (words.length ? (i + 1) % words.length : 0))
  }
  const prevCard = () => {
    setFlipped(false)
    setCardIndex((i) => (words.length ? (i - 1 + words.length) % words.length : 0))
  }
  const shuffleDeck = () => {
    setFlipped(false)
    setCardIndex(0)
    // Xao tron bang cach dao thu tu hien thi (khong goi lai API).
    setFavorites((list) => [...list].sort(() => Math.random() - 0.5))
  }

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">Từ vựng yêu thích ❤️</h1>
      <p className="text-gray-600 dark:text-gray-300 mt-1">
        Các từ bạn đã lưu bằng nút trái tim ở trang Từ vựng. Ôn lại bằng flashcard bất cứ lúc nào.
      </p>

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
          🃏 Ôn flashcard
        </button>
        <label className="ml-auto flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-full px-3 py-2">
          <input type="checkbox" checked={showRomaji} onChange={(e) => setShowRomaji(e.target.checked)} />
          Hiện Romaji
        </label>
      </div>

      {error && <p className="mt-4 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}
      {speechError && <p className="mt-4 text-sm text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">{speechError}</p>}
      {notice && <p className="mt-4 text-green-800 dark:text-green-200 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg px-3 py-2">{notice}</p>}

      {mode === 'flashcard' ? (
        <div className="mt-6 max-w-xl mx-auto">
          {words.length === 0 ? (
            <p className="py-12 text-center text-gray-500 dark:text-gray-400">Chưa có từ yêu thích nào để ôn.</p>
          ) : (
            <>
              <Flashcard word={currentCard} flipped={flipped} onFlip={() => setFlipped((f) => !f)} showRomaji={showRomaji} />
              <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-4">
                Thẻ {cardIndex + 1} / {words.length}
              </p>
              <div className="flex flex-wrap justify-center gap-2 mt-3">
                <button onClick={prevCard} className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800">
                  ← Trước
                </button>
                <button onClick={shuffleDeck} className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800">
                  🔀 Xáo trộn
                </button>
                <button onClick={nextCard} className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700">
                  Tiếp →
                </button>
                <button
                  onClick={() => removeFavorite(currentCard.id)}
                  className="px-4 py-2 rounded-lg border border-red-200 dark:border-red-800 bg-white dark:bg-gray-900 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950"
                >
                  💔 Bỏ yêu thích
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        <>
          {loading && <p className="py-12 text-center text-gray-500 dark:text-gray-400">Đang tải từ yêu thích…</p>}
          {!loading && (
            <>
              <p className="mt-5 text-sm text-gray-600 dark:text-gray-300">
                {meta ? `${meta.total} từ đã lưu` : `${words.length} từ đã lưu`}
              </p>
              <div className="mt-3 space-y-3">
                {favorites.map((f) => {
                  const w = f.word
                  if (!w) return null
                  return (
                    <article key={f.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 md:p-5">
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
                        <span>
                          Đã lưu: {f.created_at ? new Date(f.created_at).toLocaleString('vi-VN') : '—'}
                        </span>
                        <button onClick={() => setSpeechError(speakWithFeedback(w.hiragana || w.japanese))} className="text-red-600 dark:text-red-400 font-medium hover:underline">
                          🔊 Nghe
                        </button>
                        <button
                          onClick={() => removeFavorite(w.id)}
                          className="text-red-600 dark:text-red-400 font-medium hover:underline"
                        >
                          💔 Bỏ yêu thích
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
              {favorites.length === 0 && (
                <p className="py-8 text-center text-gray-500 dark:text-gray-400">
                  Bạn chưa lưu từ nào.{' '}
                  <Link to="/vocabulary" className="text-red-600 dark:text-red-400 font-medium hover:underline">
                    Mở trang Từ vựng và bấm ❤️ để lưu →
                  </Link>
                </p>
              )}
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
