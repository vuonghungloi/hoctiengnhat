import { useEffect, useMemo, useState } from 'react'
import { alphabetApi, apiErrorMessage } from '../services/api'
import AlphabetCard from '../components/AlphabetCard'
import { speechSupported } from '../utils/speech'

const GROUPS = ['a', 'k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w', 'dakuten', 'handakuten', 'yoon']
const GROUP_LABELS = { dakuten: 'Âm đục', handakuten: 'Âm bán đục', yoon: 'Âm ghép' }

export default function AlphabetPage() {
  const [type, setType] = useState('HIRAGANA')
  const [group, setGroup] = useState('all')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showRomaji, setShowRomaji] = useState(true)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    setLoading(true)
    setError('')
    const params = { type, per_page: 250 }
    if (group !== 'all') params.group = group
    alphabetApi
      .list(params)
      .then((res) => setItems(res.data.data || []))
      .catch((err) => setError(apiErrorMessage(err, 'Không tải được bảng chữ cái.')))
      .finally(() => setLoading(false))
  }, [type, group])

  const title = type === 'HIRAGANA' ? 'Hiragana — ひらがな' : 'Katakana — カタカナ'

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">Bảng chữ cái</h1>
      <p className="text-gray-600 dark:text-gray-300 mt-1">
        Bấm vào từng chữ để nghe phát âm. {speechSupported() ? '' : 'Trình duyệt của bạn không hỗ trợ đọc phát âm.'}
      </p>

      {/* Tab loai chu */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {['HIRAGANA', 'KATAKANA'].map((t) => (
          <button
            key={t}
            onClick={() => {
              setType(t)
              setSelected(null)
            }}
            className={`px-4 py-2 rounded-full text-sm font-medium ${
              type === t ? 'bg-red-600 text-white' : 'bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200'
            }`}
          >
            {t === 'HIRAGANA' ? 'Hiragana' : 'Katakana'}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-full px-3 py-2">
          <input type="checkbox" checked={showRomaji} onChange={(e) => setShowRomaji(e.target.checked)} />
          Hiện Romaji
        </label>
      </div>

      {/* Loc theo hang chu */}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={() => setGroup('all')}
          className={`px-3 py-1.5 rounded-lg text-sm ${group === 'all' ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900' : 'bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600'}`}
        >
          Tất cả
        </button>
        {GROUPS.map((g) => (
          <button
            key={g}
            onClick={() => setGroup(g)}
            className={`px-3 py-1.5 rounded-lg text-sm uppercase ${
              group === g ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900' : 'bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600'
            }`}
          >
            {GROUP_LABELS[g] || `Hàng ${g}`}
          </button>
        ))}
      </div>

      {loading && <p className="py-12 text-center text-gray-500 dark:text-gray-400">Đang tải bảng chữ cái…</p>}
      {error && <p className="mt-4 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}

      {!loading && !error && (
        <>
          <p className="mt-5 text-sm text-gray-600 dark:text-gray-300">
            {title} — {items.length} chữ
          </p>
          <div className="mt-3 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
            {items.map((item) => (
              <AlphabetCard
                key={item.id}
                item={item}
                showRomaji={showRomaji}
                selected={selected?.id === item.id}
                onSelect={setSelected}
              />
            ))}
          </div>
          {items.length === 0 && <p className="py-8 text-center text-gray-500 dark:text-gray-400">Không có chữ nào trong nhóm này.</p>}
          {selected && (
            <div className="mt-6 bg-white dark:bg-gray-900 border border-red-100 dark:border-red-900 rounded-2xl p-5 text-center">
              <p className="text-6xl font-bold">{selected.character}</p>
              <p className="text-lg text-red-700 dark:text-red-300 font-medium mt-2">{selected.romaji}</p>
              {selected.meaning_vi && <p className="text-gray-600 dark:text-gray-300">Cách đọc gợi ý: {selected.meaning_vi}</p>}
            </div>
          )}
        </>
      )}
    </div>
  )
}
