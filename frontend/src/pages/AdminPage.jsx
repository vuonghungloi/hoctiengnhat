import { useEffect, useState } from 'react'
import { alphabetApi, apiErrorMessage, examApi, grammarApi, kanjiApi, lessonApi, listeningApi, vocabularyApi } from '../services/api'
import Modal, { inputClass, labelClass, primaryBtn, secondaryBtn } from '../components/Modal'

const GROUPS = ['a', 'k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w', 'dakuten', 'handakuten', 'yoon']
const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1']
const WORD_TYPES = ['danh từ', 'động từ', 'tính từ', 'số đếm', 'câu chào']

function Field({ label, children }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      {children}
    </div>
  )
}

function LevelField({ form, set }) {
  return (
    <Field label="Cấp độ JLPT">
      <select className={inputClass} value={form.level || 'N5'} onChange={set('level')}>
        {LEVELS.map((lv) => (
          <option key={lv} value={lv}>
            {lv}
          </option>
        ))}
      </select>
    </Field>
  )
}

export default function AdminPage() {
  const [tab, setTab] = useState('vocabulary') // vocabulary | lessons | alphabets | grammar | kanji | exams | listening
  const [counts, setCounts] = useState({ lessons: null, alphabets: null, vocabulary: null, grammar: null, kanji: null, exams: null, listening: null })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    Promise.all([
      lessonApi.list({ per_page: 1 }),
      alphabetApi.list({ per_page: 1 }),
      vocabularyApi.list({ per_page: 1 }),
      grammarApi.list({ per_page: 1 }),
      kanjiApi.list({ per_page: 1 }),
      examApi.list({ per_page: 1 }),
      listeningApi.list({ per_page: 1 }),
    ])
      .then(([l, a, v, g, k, e, li]) => {
        setCounts({
          lessons: l.data.meta?.total ?? 0,
          alphabets: a.data.meta?.total ?? 0,
          vocabulary: v.data.meta?.total ?? 0,
          grammar: g.data.meta?.total ?? 0,
          kanji: k.data.meta?.total ?? 0,
          exams: e.data.meta?.total ?? 0,
          listening: li.data.meta?.total ?? 0,
        })
      })
      .catch(() => {})
  }, [tab, notice])

  const tabs = [
    { key: 'vocabulary', label: 'Từ vựng' },
    { key: 'lessons', label: 'Bài học' },
    { key: 'alphabets', label: 'Bảng chữ cái' },
    { key: 'grammar', label: 'Ngữ pháp' },
    { key: 'kanji', label: 'Kanji' },
    { key: 'exams', label: 'Đề thi' },
    { key: 'listening', label: 'Luyện nghe' },
  ]

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">Trang quản trị</h1>
      <p className="text-gray-600 dark:text-gray-300 mt-1">
        Chỉ tài khoản ADMIN mới thấy trang này. Mọi thao tác thêm/sửa/xóa đều gọi API kèm JWT và được
        backend kiểm tra quyền.
      </p>

      <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        {[
          { label: 'Bài học', value: counts.lessons },
          { label: 'Chữ cái', value: counts.alphabets },
          { label: 'Từ vựng', value: counts.vocabulary },
          { label: 'Ngữ pháp', value: counts.grammar },
          { label: 'Kanji', value: counts.kanji },
          { label: 'Đề thi', value: counts.exams },
          { label: 'Bài nghe', value: counts.listening },
        ].map((s) => (
          <div key={s.label} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 text-center">
            <p className="text-2xl font-bold text-red-700 dark:text-red-300">{s.value ?? '…'}</p>
            <p className="text-sm text-gray-600 dark:text-gray-300">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
        Lưu ý: backend MVP chưa có API liệt kê người dùng, nên trang này chưa quản lý tài khoản người
        dùng — chỉ quản lý nội dung học tập (bài học, bảng chữ cái, từ vựng, ngữ pháp, Kanji, đề thi,
        luyện nghe). Đề thi / bài nghe đã có người làm sẽ không xóa được (để giữ lịch sử); hãy tắt
        hiển thị thay vì xóa. Âm thanh luyện nghe do trình duyệt đọc bằng Web Speech API, không có
        file mp3 — admin chỉ nhập đoạn tiếng Nhật (audio_text) và transcript.
      </div>

      {error && <p className="mt-4 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}
      {notice && <p className="mt-4 text-green-800 dark:text-green-200 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg px-3 py-2">{notice}</p>}

      <div className="mt-5 flex gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => {
              setTab(t.key)
              setError('')
              setNotice('')
            }}
            className={`px-4 py-2 rounded-full text-sm font-medium ${
              tab === t.key ? 'bg-red-600 text-white' : 'bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {tab === 'vocabulary' && <VocabularyManager onError={setError} onNotice={setNotice} />}
        {tab === 'lessons' && <LessonManager onError={setError} onNotice={setNotice} />}
        {tab === 'alphabets' && <AlphabetManager onError={setError} onNotice={setNotice} />}
        {tab === 'grammar' && <GrammarManager onError={setError} onNotice={setNotice} />}
        {tab === 'kanji' && <KanjiManager onError={setError} onNotice={setNotice} />}
        {tab === 'exams' && <ExamManager onError={setError} onNotice={setNotice} />}
        {tab === 'listening' && <ListeningManager onError={setError} onNotice={setNotice} />}
      </div>
    </div>
  )
}

// ---------- Tu vung ----------
const EMPTY_VOCAB = {
  level: 'N5',
  japanese: '',
  hiragana: '',
  romaji: '',
  meaning_vi: '',
  word_type: 'danh từ',
  lesson_id: '',
  example_jp: '',
  example_romaji: '',
  example_vi: '',
}

function VocabularyManager({ onError, onNotice }) {
  const [items, setItems] = useState([])
  const [lessons, setLessons] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [editing, setEditing] = useState(null) // null | {} (them moi) | item (sua)
  const [form, setForm] = useState(EMPTY_VOCAB)

  const load = async (search = q) => {
    setLoading(true)
    try {
      // Tu vung nay 440+ tu, vuot 1 trang 300: tai het cac trang.
      const first = await vocabularyApi.list({ q: search || undefined, per_page: 300, page: 1 })
      let all = first.data.data || []
      const pages = first.data.meta?.pages || 1
      for (let p = 2; p <= pages; p += 1) {
        const res = await vocabularyApi.list({ q: search || undefined, per_page: 300, page: p })
        all = all.concat(res.data.data || [])
      }
      setItems(all)
    } catch (err) {
      onError(apiErrorMessage(err, 'Không tải được từ vựng.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    lessonApi.list({ per_page: 100 }).then((res) => setLessons(res.data.data || [])).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openAdd = () => {
    setForm(EMPTY_VOCAB)
    setEditing({})
  }
  const openEdit = (item) => {
    setForm({ ...EMPTY_VOCAB, ...item, lesson_id: item.lesson_id ? String(item.lesson_id) : '' })
    setEditing(item)
  }
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    onError('')
    const payload = {
      ...form,
      lesson_id: form.lesson_id ? Number(form.lesson_id) : null,
    }
    try {
      if (editing?.id) {
        await vocabularyApi.update(editing.id, payload)
        onNotice(`Đã sửa từ “${form.japanese}”.`)
      } else {
        await vocabularyApi.create(payload)
        onNotice(`Đã thêm từ “${form.japanese}”.`)
      }
      setEditing(null)
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không lưu được từ vựng.'))
    }
  }

  const remove = async (item) => {
    if (!window.confirm(`Xóa từ “${item.japanese}” (${item.meaning_vi})?`)) return
    try {
      await vocabularyApi.remove(item.id)
      onNotice(`Đã xóa từ “${item.japanese}”.`)
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không xóa được từ vựng.'))
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2 items-center">
        <form
          className="flex gap-2 flex-1"
          onSubmit={(e) => {
            e.preventDefault()
            setQ(searchInput.trim())
            load(searchInput.trim())
          }}
        >
          <input
            className={`${inputClass} max-w-sm`}
            placeholder="Tìm từ để sửa/xóa…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className={secondaryBtn}>
            Tìm
          </button>
        </form>
        <button onClick={openAdd} className={primaryBtn}>
          + Thêm từ vựng
        </button>
      </div>

      {loading ? (
        <p className="py-8 text-center text-gray-500 dark:text-gray-400">Đang tải…</p>
      ) : (
        <div className="mt-4 overflow-x-auto bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-800 text-left text-gray-600 dark:text-gray-300">
                <th className="px-4 py-3">Tiếng Nhật</th>
                <th className="px-4 py-3">Romaji</th>
                <th className="px-4 py-3">Nghĩa</th>
                <th className="px-4 py-3">Loại từ</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {items.map((w) => (
                <tr key={w.id} className="border-t border-gray-100 dark:border-gray-700">
                  <td className="px-4 py-3 font-bold">{w.japanese}</td>
                  <td className="px-4 py-3">{w.romaji}</td>
                  <td className="px-4 py-3">{w.meaning_vi}</td>
                  <td className="px-4 py-3">{w.word_type}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button onClick={() => openEdit(w)} className="text-red-600 dark:text-red-400 font-medium hover:underline">
                      Sửa
                    </button>
                    <button onClick={() => remove(w)} className="text-gray-600 dark:text-gray-300 font-medium hover:underline">
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length === 0 && <p className="py-8 text-center text-gray-500 dark:text-gray-400">Không có từ nào.</p>}
        </div>
      )}

      {editing && (
        <Modal title={editing.id ? 'Sửa từ vựng' : 'Thêm từ vựng'} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tiếng Nhật *">
                <input className={inputClass} value={form.japanese} onChange={set('japanese')} required />
              </Field>
              <Field label="Hiragana *">
                <input className={inputClass} value={form.hiragana} onChange={set('hiragana')} required />
              </Field>
              <Field label="Romaji *">
                <input className={inputClass} value={form.romaji} onChange={set('romaji')} required />
              </Field>
              <Field label="Nghĩa tiếng Việt *">
                <input className={inputClass} value={form.meaning_vi} onChange={set('meaning_vi')} required />
              </Field>
              <Field label="Loại từ">
                <select className={inputClass} value={form.word_type} onChange={set('word_type')}>
                  {WORD_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </Field>
              <LevelField form={form} set={set} />
              <Field label="Bài học">
                <select className={inputClass} value={form.lesson_id} onChange={set('lesson_id')}>
                  <option value="">— Không gắn bài —</option>
                  {lessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Ví dụ tiếng Nhật">
              <input className={inputClass} value={form.example_jp} onChange={set('example_jp')} />
            </Field>
            <Field label="Ví dụ Romaji">
              <input className={inputClass} value={form.example_romaji} onChange={set('example_romaji')} />
            </Field>
            <Field label="Dịch ví dụ">
              <input className={inputClass} value={form.example_vi} onChange={set('example_vi')} />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className={secondaryBtn}>
                Hủy
              </button>
              <button type="submit" className={primaryBtn}>
                Lưu
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ---------- Bai hoc ----------
const EMPTY_LESSON = { title: '', description: '', lesson_type: 'vocabulary', level: 'N5', order_number: 0, is_active: true }

function LessonManager({ onError, onNotice }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_LESSON)

  const load = async () => {
    setLoading(true)
    try {
      const res = await lessonApi.list({ per_page: 100 })
      setItems(res.data.data || [])
    } catch (err) {
      onError(apiErrorMessage(err, 'Không tải được bài học.'))
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: key === 'is_active' ? e.target.checked : e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    onError('')
    const payload = { ...form, order_number: Number(form.order_number) || 0 }
    try {
      if (editing?.id) {
        await lessonApi.update(editing.id, payload)
        onNotice(`Đã sửa bài “${form.title}”.`)
      } else {
        await lessonApi.create(payload)
        onNotice(`Đã thêm bài “${form.title}”.`)
      }
      setEditing(null)
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không lưu được bài học.'))
    }
  }

  const remove = async (item) => {
    if (!window.confirm(`Xóa bài học “${item.title}”? Các từ vựng gắn bài này sẽ mất liên kết.`)) return
    try {
      await lessonApi.remove(item.id)
      onNotice(`Đã xóa bài “${item.title}”.`)
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không xóa được bài học.'))
    }
  }

  return (
    <div>
      <div className="flex justify-end">
        <button
          onClick={() => {
            setForm(EMPTY_LESSON)
            setEditing({})
          }}
          className={primaryBtn}
        >
          + Thêm bài học
        </button>
      </div>
      {loading ? (
        <p className="py-8 text-center text-gray-500 dark:text-gray-400">Đang tải…</p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((l) => (
            <div key={l.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-gray-900 dark:text-gray-50">
                  {l.order_number}. {l.title}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {l.lesson_type} · {l.level} · {l.is_active ? 'Đang hiển thị' : 'Đã ẩn'}
                </p>
                {l.description && <p className="text-sm text-gray-500 dark:text-gray-400">{l.description}</p>}
              </div>
              <div className="space-x-3">
                <button
                  onClick={() => {
                    setForm({ ...EMPTY_LESSON, ...l })
                    setEditing(l)
                  }}
                  className="text-red-600 dark:text-red-400 font-medium hover:underline"
                >
                  Sửa
                </button>
                <button onClick={() => remove(l)} className="text-gray-600 dark:text-gray-300 font-medium hover:underline">
                  Xóa
                </button>
              </div>
            </div>
          ))}
          {items.length === 0 && <p className="py-8 text-center text-gray-500 dark:text-gray-400">Chưa có bài học nào.</p>}
        </div>
      )}
      {editing && (
        <Modal title={editing.id ? 'Sửa bài học' : 'Thêm bài học'} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-3">
            <Field label="Tên bài *">
              <input className={inputClass} value={form.title} onChange={set('title')} required />
            </Field>
            <Field label="Mô tả">
              <textarea className={inputClass} rows={3} value={form.description || ''} onChange={set('description')} />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Loại bài">
                <select className={inputClass} value={form.lesson_type} onChange={set('lesson_type')}>
                  <option value="alphabet">alphabet</option>
                  <option value="vocabulary">vocabulary</option>
                  <option value="grammar">grammar</option>
                  <option value="kanji">kanji</option>
                </select>
              </Field>
              <Field label="Trình độ">
                <select className={inputClass} value={form.level || 'N5'} onChange={set('level')}>
                  {LEVELS.map((lv) => (
                    <option key={lv} value={lv}>
                      {lv}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Thứ tự">
                <input type="number" className={inputClass} value={form.order_number} onChange={set('order_number')} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
              <input type="checkbox" checked={form.is_active} onChange={set('is_active')} />
              Hiển thị bài học
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className={secondaryBtn}>
                Hủy
              </button>
              <button type="submit" className={primaryBtn}>
                Lưu
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ---------- Bang chu cai ----------
const EMPTY_ALPHA = { character: '', romaji: '', meaning_vi: '', alphabet_type: 'HIRAGANA', group_name: 'a' }

function AlphabetManager({ onError, onNotice }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [type, setType] = useState('HIRAGANA')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_ALPHA)

  const load = async (t = type) => {
    setLoading(true)
    try {
      const res = await alphabetApi.list({ type: t, per_page: 300 })
      setItems(res.data.data || [])
    } catch (err) {
      onError(apiErrorMessage(err, 'Không tải được bảng chữ cái.'))
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    onError('')
    try {
      if (editing?.id) {
        await alphabetApi.update(editing.id, form)
        onNotice(`Đã sửa chữ “${form.character}”.`)
      } else {
        await alphabetApi.create(form)
        onNotice(`Đã thêm chữ “${form.character}”.`)
      }
      setEditing(null)
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không lưu được chữ cái.'))
    }
  }

  const remove = async (item) => {
    if (!window.confirm(`Xóa chữ “${item.character}” (${item.romaji})?`)) return
    try {
      await alphabetApi.remove(item.id)
      onNotice(`Đã xóa chữ “${item.character}”.`)
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không xóa được chữ cái.'))
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2 items-center">
        {['HIRAGANA', 'KATAKANA'].map((t) => (
          <button
            key={t}
            onClick={() => setType(t)}
            className={`px-4 py-2 rounded-full text-sm font-medium ${type === t ? 'bg-red-600 text-white' : 'bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600'}`}
          >
            {t}
          </button>
        ))}
        <button
          onClick={() => {
            setForm({ ...EMPTY_ALPHA, alphabet_type: type })
            setEditing({})
          }}
          className={`${primaryBtn} ml-auto`}
        >
          + Thêm chữ cái
        </button>
      </div>
      {loading ? (
        <p className="py-8 text-center text-gray-500 dark:text-gray-400">Đang tải…</p>
      ) : (
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {items.map((a) => (
            <div key={a.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-3 text-center">
              <p className="text-3xl font-bold">{a.character}</p>
              <p className="text-red-700 dark:text-red-300 font-medium">{a.romaji}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Hàng {a.group_name} {a.meaning_vi ? `· ${a.meaning_vi}` : ''}
              </p>
              <div className="mt-2 space-x-3 text-sm">
                <button
                  onClick={() => {
                    setForm({ ...EMPTY_ALPHA, ...a })
                    setEditing(a)
                  }}
                  className="text-red-600 dark:text-red-400 font-medium hover:underline"
                >
                  Sửa
                </button>
                <button onClick={() => remove(a)} className="text-gray-600 dark:text-gray-300 font-medium hover:underline">
                  Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {editing && (
        <Modal title={editing.id ? 'Sửa chữ cái' : 'Thêm chữ cái'} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Ký tự *">
                <input className={inputClass} value={form.character} onChange={set('character')} required />
              </Field>
              <Field label="Romaji *">
                <input className={inputClass} value={form.romaji} onChange={set('romaji')} required />
              </Field>
              <Field label="Gợi ý cách đọc">
                <input className={inputClass} value={form.meaning_vi || ''} onChange={set('meaning_vi')} />
              </Field>
              <Field label="Hàng chữ">
                <select className={inputClass} value={form.group_name} onChange={set('group_name')}>
                  {GROUPS.map((g) => (
                    <option key={g} value={g}>
                      Hàng {g}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Loại bảng chữ">
              <select className={inputClass} value={form.alphabet_type} onChange={set('alphabet_type')}>
                <option value="HIRAGANA">HIRAGANA</option>
                <option value="KATAKANA">KATAKANA</option>
              </select>
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className={secondaryBtn}>
                Hủy
              </button>
              <button type="submit" className={primaryBtn}>
                Lưu
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ---------- Ngu phap ----------
const EMPTY_GRAMMAR = {
  level: 'N5',
  grammar_pattern: '',
  romaji: '',
  meaning_vi: '',
  explanation: '',
  example_jp: '',
  example_romaji: '',
  example_vi: '',
  lesson_id: '',
}

function GrammarManager({ onError, onNotice }) {
  const [items, setItems] = useState([])
  const [lessons, setLessons] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_GRAMMAR)

  const load = async (search = q) => {
    setLoading(true)
    try {
      const res = await grammarApi.list({ q: search || undefined, per_page: 300 })
      setItems(res.data.data || [])
    } catch (err) {
      onError(apiErrorMessage(err, 'Không tải được ngữ pháp.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    lessonApi.list({ per_page: 100 }).then((res) => setLessons(res.data.data || [])).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openAdd = () => {
    setForm(EMPTY_GRAMMAR)
    setEditing({})
  }
  const openEdit = (item) => {
    setForm({ ...EMPTY_GRAMMAR, ...item, lesson_id: item.lesson_id ? String(item.lesson_id) : '' })
    setEditing(item)
  }
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    onError('')
    const payload = { ...form, lesson_id: form.lesson_id ? Number(form.lesson_id) : null }
    try {
      if (editing?.id) {
        await grammarApi.update(editing.id, payload)
        onNotice(`Đã sửa mẫu “${form.grammar_pattern}”.`)
      } else {
        await grammarApi.create(payload)
        onNotice(`Đã thêm mẫu “${form.grammar_pattern}”.`)
      }
      setEditing(null)
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không lưu được ngữ pháp.'))
    }
  }

  const remove = async (item) => {
    if (!window.confirm(`Xóa mẫu ngữ pháp “${item.grammar_pattern}”?`)) return
    try {
      await grammarApi.remove(item.id)
      onNotice(`Đã xóa mẫu “${item.grammar_pattern}”.`)
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không xóa được ngữ pháp.'))
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2 items-center">
        <form
          className="flex gap-2 flex-1"
          onSubmit={(e) => {
            e.preventDefault()
            setQ(searchInput.trim())
            load(searchInput.trim())
          }}
        >
          <input
            className={`${inputClass} max-w-sm`}
            placeholder="Tìm mẫu câu để sửa/xóa…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className={secondaryBtn}>
            Tìm
          </button>
        </form>
        <button onClick={openAdd} className={primaryBtn}>
          + Thêm ngữ pháp
        </button>
      </div>

      {loading ? (
        <p className="py-8 text-center text-gray-500 dark:text-gray-400">Đang tải…</p>
      ) : (
        <div className="mt-4 overflow-x-auto bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-800 text-left text-gray-600 dark:text-gray-300">
                <th className="px-4 py-3">Mẫu câu</th>
                <th className="px-4 py-3">Romaji</th>
                <th className="px-4 py-3">Nghĩa</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {items.map((g) => (
                <tr key={g.id} className="border-t border-gray-100 dark:border-gray-700">
                  <td className="px-4 py-3 font-bold">{g.grammar_pattern}</td>
                  <td className="px-4 py-3">{g.romaji}</td>
                  <td className="px-4 py-3">{g.meaning_vi}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button onClick={() => openEdit(g)} className="text-red-600 dark:text-red-400 font-medium hover:underline">
                      Sửa
                    </button>
                    <button onClick={() => remove(g)} className="text-gray-600 dark:text-gray-300 font-medium hover:underline">
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length === 0 && <p className="py-8 text-center text-gray-500 dark:text-gray-400">Không có mẫu ngữ pháp nào.</p>}
        </div>
      )}

      {editing && (
        <Modal title={editing.id ? 'Sửa ngữ pháp' : 'Thêm ngữ pháp'} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Mẫu câu *">
                <input className={inputClass} value={form.grammar_pattern} onChange={set('grammar_pattern')} required />
              </Field>
              <Field label="Romaji">
                <input className={inputClass} value={form.romaji} onChange={set('romaji')} />
              </Field>
              <Field label="Nghĩa tiếng Việt *">
                <input className={inputClass} value={form.meaning_vi} onChange={set('meaning_vi')} required />
              </Field>
              <LevelField form={form} set={set} />
              <Field label="Bài học">
                <select className={inputClass} value={form.lesson_id} onChange={set('lesson_id')}>
                  <option value="">— Không gắn bài —</option>
                  {lessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Giải thích">
              <textarea className={inputClass} rows={3} value={form.explanation} onChange={set('explanation')} />
            </Field>
            <Field label="Ví dụ tiếng Nhật">
              <input className={inputClass} value={form.example_jp} onChange={set('example_jp')} />
            </Field>
            <Field label="Ví dụ Romaji">
              <input className={inputClass} value={form.example_romaji} onChange={set('example_romaji')} />
            </Field>
            <Field label="Dịch ví dụ">
              <input className={inputClass} value={form.example_vi} onChange={set('example_vi')} />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className={secondaryBtn}>
                Hủy
              </button>
              <button type="submit" className={primaryBtn}>
                Lưu
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ---------- Kanji ----------
const EMPTY_KANJI = {
  level: 'N5',
  character: '',
  meaning_vi: '',
  onyomi: '',
  kunyomi: '',
  onyomi_romaji: '',
  kunyomi_romaji: '',
  stroke_count: 1,
  example: '',
  example_romaji: '',
  lesson_id: '',
}

function KanjiManager({ onError, onNotice }) {
  const [items, setItems] = useState([])
  const [lessons, setLessons] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_KANJI)

  const load = async (search = q) => {
    setLoading(true)
    try {
      const res = await kanjiApi.list({ q: search || undefined, per_page: 300 })
      setItems(res.data.data || [])
    } catch (err) {
      onError(apiErrorMessage(err, 'Không tải được Kanji.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    lessonApi.list({ per_page: 100 }).then((res) => setLessons(res.data.data || [])).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openAdd = () => {
    setForm(EMPTY_KANJI)
    setEditing({})
  }
  const openEdit = (item) => {
    setForm({ ...EMPTY_KANJI, ...item, lesson_id: item.lesson_id ? String(item.lesson_id) : '' })
    setEditing(item)
  }
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    onError('')
    const payload = {
      ...form,
      lesson_id: form.lesson_id ? Number(form.lesson_id) : null,
      stroke_count: Number(form.stroke_count),
    }
    try {
      if (editing?.id) {
        await kanjiApi.update(editing.id, payload)
        onNotice(`Đã sửa Kanji “${form.character}”.`)
      } else {
        await kanjiApi.create(payload)
        onNotice(`Đã thêm Kanji “${form.character}”.`)
      }
      setEditing(null)
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không lưu được Kanji.'))
    }
  }

  const remove = async (item) => {
    if (!window.confirm(`Xóa Kanji “${item.character}” (${item.meaning_vi})?`)) return
    try {
      await kanjiApi.remove(item.id)
      onNotice(`Đã xóa Kanji “${item.character}”.`)
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không xóa được Kanji.'))
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2 items-center">
        <form
          className="flex gap-2 flex-1"
          onSubmit={(e) => {
            e.preventDefault()
            setQ(searchInput.trim())
            load(searchInput.trim())
          }}
        >
          <input
            className={`${inputClass} max-w-sm`}
            placeholder="Tìm Kanji để sửa/xóa…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className={secondaryBtn}>
            Tìm
          </button>
        </form>
        <button onClick={openAdd} className={primaryBtn}>
          + Thêm Kanji
        </button>
      </div>

      {loading ? (
        <p className="py-8 text-center text-gray-500 dark:text-gray-400">Đang tải…</p>
      ) : (
        <div className="mt-4 overflow-x-auto bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-800 text-left text-gray-600 dark:text-gray-300">
                <th className="px-4 py-3">Kanji</th>
                <th className="px-4 py-3">Nghĩa</th>
                <th className="px-4 py-3">Âm On</th>
                <th className="px-4 py-3">Âm Kun</th>
                <th className="px-4 py-3">Số nét</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {items.map((k) => (
                <tr key={k.id} className="border-t border-gray-100 dark:border-gray-700">
                  <td className="px-4 py-3 text-xl font-bold">{k.character}</td>
                  <td className="px-4 py-3">{k.meaning_vi}</td>
                  <td className="px-4 py-3">{k.onyomi}</td>
                  <td className="px-4 py-3">{k.kunyomi}</td>
                  <td className="px-4 py-3">{k.stroke_count}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button onClick={() => openEdit(k)} className="text-red-600 dark:text-red-400 font-medium hover:underline">
                      Sửa
                    </button>
                    <button onClick={() => remove(k)} className="text-gray-600 dark:text-gray-300 font-medium hover:underline">
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length === 0 && <p className="py-8 text-center text-gray-500 dark:text-gray-400">Không có chữ Kanji nào.</p>}
        </div>
      )}

      {editing && (
        <Modal title={editing.id ? 'Sửa Kanji' : 'Thêm Kanji'} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Chữ Kanji *">
                <input className={inputClass} value={form.character} onChange={set('character')} required />
              </Field>
              <Field label="Nghĩa tiếng Việt *">
                <input className={inputClass} value={form.meaning_vi} onChange={set('meaning_vi')} required />
              </Field>
              <Field label="Âm On">
                <input className={inputClass} value={form.onyomi || ''} onChange={set('onyomi')} />
              </Field>
              <Field label="Âm Kun">
                <input className={inputClass} value={form.kunyomi || ''} onChange={set('kunyomi')} />
              </Field>
              <Field label="Romaji âm On">
                <input className={inputClass} value={form.onyomi_romaji || ''} onChange={set('onyomi_romaji')} />
              </Field>
              <Field label="Romaji âm Kun">
                <input className={inputClass} value={form.kunyomi_romaji || ''} onChange={set('kunyomi_romaji')} />
              </Field>
              <Field label="Số nét *">
                <input type="number" min={1} className={inputClass} value={form.stroke_count} onChange={set('stroke_count')} required />
              </Field>
              <LevelField form={form} set={set} />
              <Field label="Bài học">
                <select className={inputClass} value={form.lesson_id} onChange={set('lesson_id')}>
                  <option value="">— Không gắn bài —</option>
                  {lessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Ví dụ">
              <input className={inputClass} value={form.example || ''} onChange={set('example')} />
            </Field>
            <Field label="Ví dụ Romaji">
              <input className={inputClass} value={form.example_romaji || ''} onChange={set('example_romaji')} />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className={secondaryBtn}>
                Hủy
              </button>
              <button type="submit" className={primaryBtn}>
                Lưu
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ---------- De thi ----------
const EMPTY_EXAM = {
  title: '',
  description: '',
  duration_minutes: 30,
  pass_score: 60,
  is_active: true,
}
const QUESTION_TYPE_LABELS = { vocab: 'Từ vựng', grammar: 'Ngữ pháp', kanji: 'Kanji', alphabet: 'Bảng chữ cái' }

function ExamManager({ onError, onNotice }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null) // null | {} them moi | exam sua
  const [form, setForm] = useState(EMPTY_EXAM)
  const [selectedId, setSelectedId] = useState(null)
  const [questions, setQuestions] = useState([])
  const [qLoading, setQLoading] = useState(false)
  const [editingQ, setEditingQ] = useState(null) // null | {} them moi | question sua
  const [qForm, setQForm] = useState(null)
  const [addingOptionFor, setAddingOptionFor] = useState(null)
  const [newOptionText, setNewOptionText] = useState('')
  const [newOptionCorrect, setNewOptionCorrect] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const res = await examApi.list({ per_page: 100 })
      setItems(res.data.data || [])
    } catch (err) {
      onError(apiErrorMessage(err, 'Không tải được đề thi.'))
    } finally {
      setLoading(false)
    }
  }
  const loadQuestions = async (examId) => {
    setQLoading(true)
    try {
      const res = await examApi.listQuestions(examId, { per_page: 100 })
      setQuestions(res.data.data || [])
    } catch (err) {
      onError(apiErrorMessage(err, 'Không tải được câu hỏi.'))
    } finally {
      setQLoading(false)
    }
  }
  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: key === 'is_active' ? e.target.checked : e.target.value }))

  const saveExam = async (e) => {
    e.preventDefault()
    onError('')
    const payload = {
      ...form,
      duration_minutes: Number(form.duration_minutes) || 30,
      pass_score: Number(form.pass_score) || 60,
    }
    try {
      if (editing?.id) {
        await examApi.update(editing.id, payload)
        onNotice(`Đã sửa đề “${form.title}”.`)
      } else {
        await examApi.create(payload)
        onNotice(`Đã thêm đề “${form.title}”.`)
      }
      setEditing(null)
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không lưu được đề thi.'))
    }
  }

  const removeExam = async (item) => {
    if (!window.confirm(`Xóa đề “${item.title}”? Đề đã có người làm bài sẽ bị chặn xóa.`)) return
    try {
      await examApi.remove(item.id)
      onNotice(`Đã xóa đề “${item.title}”.`)
      if (selectedId === item.id) {
        setSelectedId(null)
        setQuestions([])
      }
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không xóa được đề thi.'))
    }
  }

  const selectExam = (item) => {
    setSelectedId(item.id)
    setEditingQ(null)
    loadQuestions(item.id)
  }

  // ----- Cau hoi -----
  const openAddQuestion = () => {
    setQForm({
      question_text: '',
      question_type: 'vocab',
      explanation: '',
      points: 1,
      options: ['', '', '', ''],
      correctIdx: 0,
    })
    setEditingQ({})
  }
  const openEditQuestion = (q) => {
    setQForm({
      question_text: q.question_text,
      question_type: q.question_type,
      explanation: q.explanation || '',
      points: q.points ?? 1,
      options: q.options.map((o) => o.option_text),
      correctIdx: Math.max(0, q.options.findIndex((o) => o.is_correct)),
      optionIds: q.options.map((o) => o.id),
    })
    setEditingQ(q)
  }
  const setQ = (key) => (e) => setQForm((f) => ({ ...f, [key]: e.target.value }))
  const setOptionText = (i) => (e) =>
    setQForm((f) => ({ ...f, options: f.options.map((o, j) => (j === i ? e.target.value : o)) }))

  const saveQuestion = async (e) => {
    e.preventDefault()
    onError('')
    const texts = qForm.options.map((t) => t.trim())
    if (texts.some((t) => !t)) {
      onError('Mỗi câu hỏi cần đủ 4 phương án (không để trống).')
      return
    }
    try {
      if (editingQ?.id) {
        // Sua cau hoi + cac phuong an da co (gom ca co dap an dung).
        await examApi.updateQuestion(editingQ.id, {
          question_text: qForm.question_text,
          question_type: qForm.question_type,
          explanation: qForm.explanation,
          points: Number(qForm.points) || 1,
        })
        for (let i = 0; i < qForm.optionIds.length; i++) {
          await examApi.updateOption(qForm.optionIds[i], {
            option_text: texts[i],
            is_correct: i === qForm.correctIdx,
          })
        }
        onNotice('Đã sửa câu hỏi.')
      } else {
        const res = await examApi.createQuestion(selectedId, {
          question_text: qForm.question_text,
          question_type: qForm.question_type,
          explanation: qForm.explanation,
          points: Number(qForm.points) || 1,
        })
        const qid = res.data.data.id
        for (let i = 0; i < texts.length; i++) {
          await examApi.createOption(qid, { option_text: texts[i], is_correct: i === qForm.correctIdx })
        }
        onNotice('Đã thêm câu hỏi mới (4 phương án, 1 đáp án đúng).')
      }
      setEditingQ(null)
      loadQuestions(selectedId)
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không lưu được câu hỏi.'))
    }
  }

  const removeQuestion = async (q) => {
    if (!window.confirm(`Xóa câu hỏi “${q.question_text.slice(0, 60)}…”?`)) return
    try {
      await examApi.removeQuestion(q.id)
      onNotice('Đã xóa câu hỏi.')
      loadQuestions(selectedId)
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không xóa được câu hỏi.'))
    }
  }

  const markCorrect = async (q, opt) => {
    try {
      // Chi 1 dap an dung: bat dung cho phuong an nay, tat cac phuong an khac.
      for (const o of q.options) {
        if (o.is_correct !== (o.id === opt.id)) {
          await examApi.updateOption(o.id, { is_correct: o.id === opt.id })
        }
      }
      loadQuestions(selectedId)
    } catch (err) {
      onError(apiErrorMessage(err, 'Không đổi được đáp án đúng.'))
    }
  }

  const addOption = async (q) => {
    if (!newOptionText.trim()) return
    try {
      if (newOptionCorrect) {
        for (const o of q.options) {
          if (o.is_correct) await examApi.updateOption(o.id, { is_correct: false })
        }
      }
      await examApi.createOption(q.id, { option_text: newOptionText.trim(), is_correct: newOptionCorrect })
      setNewOptionText('')
      setNewOptionCorrect(false)
      setAddingOptionFor(null)
      loadQuestions(selectedId)
    } catch (err) {
      onError(apiErrorMessage(err, 'Không thêm được phương án.'))
    }
  }

  const removeOption = async (q, opt) => {
    if (!window.confirm(`Xóa phương án “${opt.option_text}”?`)) return
    try {
      await examApi.removeOption(opt.id)
      loadQuestions(selectedId)
    } catch (err) {
      onError(apiErrorMessage(err, 'Không xóa được phương án.'))
    }
  }

  const selectedExam = items.find((x) => x.id === selectedId)

  return (
    <div>
      <div className="flex justify-end">
        <button
          onClick={() => {
            setForm(EMPTY_EXAM)
            setEditing({})
          }}
          className={primaryBtn}
        >
          + Thêm đề thi
        </button>
      </div>

      {loading ? (
        <p className="py-8 text-center text-gray-500 dark:text-gray-400">Đang tải…</p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((e) => (
            <div
              key={e.id}
              className={`bg-white dark:bg-gray-900 border rounded-2xl p-4 ${selectedId === e.id ? 'border-red-400 ring-1 ring-red-300 dark:ring-red-700' : 'border-gray-200 dark:border-gray-700'}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-gray-900 dark:text-gray-50">{e.title}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    {e.duration_minutes} phút · {e.total_questions} câu · Điểm đạt {e.pass_score}
                    {' · '}
                    {e.is_active ? 'Đang hiển thị' : 'Đã ẩn'}
                  </p>
                  {e.description && <p className="text-sm text-gray-500 dark:text-gray-400">{e.description}</p>}
                </div>
                <div className="space-x-3">
                  <button onClick={() => selectExam(e)} className="text-red-600 dark:text-red-400 font-medium hover:underline">
                    Quản lý câu hỏi
                  </button>
                  <button
                    onClick={() => {
                      setForm({ ...EMPTY_EXAM, ...e })
                      setEditing(e)
                    }}
                    className="text-red-600 dark:text-red-400 font-medium hover:underline"
                  >
                    Sửa
                  </button>
                  <button onClick={() => removeExam(e)} className="text-gray-600 dark:text-gray-300 font-medium hover:underline">
                    Xóa
                  </button>
                </div>
              </div>

              {selectedId === e.id && (
                <div className="mt-4 border-t border-gray-100 dark:border-gray-700 pt-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-gray-900 dark:text-gray-50">Câu hỏi của đề “{e.title}”</h3>
                    <button onClick={openAddQuestion} className={primaryBtn}>
                      + Thêm câu hỏi
                    </button>
                  </div>
                  {qLoading ? (
                    <p className="py-4 text-center text-gray-500 dark:text-gray-400">Đang tải câu hỏi…</p>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {questions.map((q, qi) => (
                        <div key={q.id} className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <p className="font-bold text-gray-900 dark:text-gray-50">
                              Câu {qi + 1}. {q.question_text}
                              <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 font-medium">
                                {QUESTION_TYPE_LABELS[q.question_type] || q.question_type}
                              </span>
                            </p>
                            <div className="space-x-3 text-sm">
                              <button onClick={() => openEditQuestion(q)} className="text-red-600 dark:text-red-400 font-medium hover:underline">
                                Sửa
                              </button>
                              <button onClick={() => removeQuestion(q)} className="text-gray-600 dark:text-gray-300 font-medium hover:underline">
                                Xóa
                              </button>
                            </div>
                          </div>
                          {q.explanation && <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">Giải thích: {q.explanation}</p>}
                          <ul className="mt-2 space-y-1 text-sm">
                            {q.options.map((o) => (
                              <li
                                key={o.id}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${
                                  o.is_correct ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 font-medium' : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200'
                                }`}
                              >
                                <span className="flex-1">
                                  {o.option_text}
                                  {o.is_correct && ' ✓ Đáp án đúng'}
                                </span>
                                {!o.is_correct && (
                                  <button onClick={() => markCorrect(q, o)} className="text-xs text-red-600 dark:text-red-400 hover:underline">
                                    Đặt làm đáp án đúng
                                  </button>
                                )}
                                <button onClick={() => removeOption(q, o)} className="text-xs text-gray-500 dark:text-gray-400 hover:underline">
                                  Xóa
                                </button>
                              </li>
                            ))}
                          </ul>
                          {addingOptionFor === q.id ? (
                            <div className="mt-2 flex flex-wrap gap-2 items-center">
                              <input
                                className={`${inputClass} max-w-xs`}
                                placeholder="Nội dung phương án mới…"
                                value={newOptionText}
                                onChange={(e) => setNewOptionText(e.target.value)}
                              />
                              <label className="flex items-center gap-1 text-sm text-gray-700 dark:text-gray-200">
                                <input type="checkbox" checked={newOptionCorrect} onChange={(e) => setNewOptionCorrect(e.target.checked)} />
                                Là đáp án đúng
                              </label>
                              <button onClick={() => addOption(q)} className={primaryBtn}>
                                Thêm
                              </button>
                              <button onClick={() => setAddingOptionFor(null)} className={secondaryBtn}>
                                Hủy
                              </button>
                            </div>
                          ) : (
                            <button onClick={() => setAddingOptionFor(q.id)} className="mt-2 text-sm text-red-600 dark:text-red-400 font-medium hover:underline">
                              + Thêm phương án
                            </button>
                          )}
                        </div>
                      ))}
                      {questions.length === 0 && <p className="py-4 text-center text-gray-500 dark:text-gray-400">Đề này chưa có câu hỏi nào.</p>}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
          {items.length === 0 && <p className="py-8 text-center text-gray-500 dark:text-gray-400">Chưa có đề thi nào.</p>}
        </div>
      )}

      {editing && (
        <Modal title={editing.id ? 'Sửa đề thi' : 'Thêm đề thi'} onClose={() => setEditing(null)}>
          <form onSubmit={saveExam} className="space-y-3">
            <Field label="Tên đề *">
              <input className={inputClass} value={form.title} onChange={set('title')} required />
            </Field>
            <Field label="Mô tả">
              <textarea className={inputClass} rows={3} value={form.description || ''} onChange={set('description')} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Thời gian (phút)">
                <input type="number" min={1} className={inputClass} value={form.duration_minutes} onChange={set('duration_minutes')} />
              </Field>
              <Field label="Điểm đạt (0-100)">
                <input type="number" min={0} max={100} className={inputClass} value={form.pass_score} onChange={set('pass_score')} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
              <input type="checkbox" checked={form.is_active} onChange={set('is_active')} />
              Hiển thị đề thi
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className={secondaryBtn}>
                Hủy
              </button>
              <button type="submit" className={primaryBtn}>
                Lưu
              </button>
            </div>
          </form>
        </Modal>
      )}

      {editingQ && qForm && (
        <Modal title={editingQ.id ? 'Sửa câu hỏi' : 'Thêm câu hỏi'} onClose={() => setEditingQ(null)}>
          <form onSubmit={saveQuestion} className="space-y-3">
            <Field label="Nội dung câu hỏi *">
              <textarea className={inputClass} rows={2} value={qForm.question_text} onChange={setQ('question_text')} required />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Loại câu hỏi">
                <select className={inputClass} value={qForm.question_type} onChange={setQ('question_type')}>
                  {Object.entries(QUESTION_TYPE_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Điểm">
                <input type="number" min={0} step="0.5" className={inputClass} value={qForm.points} onChange={setQ('points')} />
              </Field>
            </div>
            <Field label="Giải thích (hiện sau khi nộp bài)">
              <textarea className={inputClass} rows={2} value={qForm.explanation} onChange={setQ('explanation')} />
            </Field>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
              4 phương án — chọn 1 đáp án đúng (radio bên phải):
            </p>
            {qForm.options.map((opt, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  className={inputClass}
                  placeholder={`Phương án ${i + 1}`}
                  value={opt}
                  onChange={setOptionText(i)}
                  required
                />
                <label className="flex items-center gap-1 text-sm text-gray-700 dark:text-gray-200 shrink-0" title="Đáp án đúng">
                  <input
                    type="radio"
                    name="correct-option"
                    checked={qForm.correctIdx === i}
                    onChange={() => setQForm((f) => ({ ...f, correctIdx: i }))}
                  />
                  Đúng
                </label>
              </div>
            ))}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingQ(null)} className={secondaryBtn}>
                Hủy
              </button>
              <button type="submit" className={primaryBtn}>
                Lưu
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ---------- Luyen nghe ----------
const EMPTY_LISTENING = {
  title: '',
  description: '',
  lesson_id: '',
  audio_text: '',
  transcript_jp: '',
  transcript_romaji: '',
  translation_vi: '',
  difficulty: 1,
  order_number: 0,
  is_active: true,
}
const DIFFICULTY_LABELS = { 1: 'Dễ', 2: 'Trung bình', 3: 'Khó' }

function ListeningManager({ onError, onNotice }) {
  const [items, setItems] = useState([])
  const [lessons, setLessons] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null) // null | {} them moi | bai nghe sua
  const [form, setForm] = useState(EMPTY_LISTENING)
  const [selectedId, setSelectedId] = useState(null)
  const [questions, setQuestions] = useState([])
  const [qLoading, setQLoading] = useState(false)
  const [editingQ, setEditingQ] = useState(null) // null | {} them moi | cau hoi sua
  const [qForm, setQForm] = useState(null)
  const [addingOptionFor, setAddingOptionFor] = useState(null)
  const [newOptionText, setNewOptionText] = useState('')
  const [newOptionCorrect, setNewOptionCorrect] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const res = await listeningApi.list({ per_page: 100 })
      setItems(res.data.data || [])
      const lr = await lessonApi.list({ per_page: 100 })
      setLessons(lr.data.data || [])
    } catch (err) {
      onError(apiErrorMessage(err, 'Không tải được bài luyện nghe.'))
    } finally {
      setLoading(false)
    }
  }
  const loadQuestions = async (exerciseId) => {
    setQLoading(true)
    try {
      const res = await listeningApi.listQuestions(exerciseId, { per_page: 100 })
      setQuestions(res.data.data || [])
    } catch (err) {
      onError(apiErrorMessage(err, 'Không tải được câu hỏi.'))
    } finally {
      setQLoading(false)
    }
  }
  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: key === 'is_active' ? e.target.checked : e.target.value }))

  const saveExercise = async (e) => {
    e.preventDefault()
    onError('')
    const payload = {
      ...form,
      lesson_id: form.lesson_id ? Number(form.lesson_id) : null,
      // Transcript mac dinh = chinh doan nghe (giong du lieu seed).
      transcript_jp: (form.transcript_jp || '').trim() || (form.audio_text || '').trim(),
      difficulty: Number(form.difficulty) || 1,
      order_number: Number(form.order_number) || 0,
    }
    try {
      if (editing?.id) {
        await listeningApi.update(editing.id, payload)
        onNotice(`Đã sửa bài nghe “${form.title}”.`)
      } else {
        await listeningApi.create(payload)
        onNotice(`Đã thêm bài nghe “${form.title}”.`)
      }
      setEditing(null)
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không lưu được bài luyện nghe.'))
    }
  }

  const removeExercise = async (item) => {
    if (!window.confirm(`Xóa bài nghe “${item.title}”? Bài đã có người luyện nghe sẽ bị chặn xóa.`)) return
    try {
      await listeningApi.remove(item.id)
      onNotice(`Đã xóa bài nghe “${item.title}”.`)
      if (selectedId === item.id) {
        setSelectedId(null)
        setQuestions([])
      }
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không xóa được bài luyện nghe.'))
    }
  }

  const selectExercise = (item) => {
    setSelectedId(item.id)
    setEditingQ(null)
    loadQuestions(item.id)
  }

  // ----- Cau hoi -----
  const openAddQuestion = () => {
    setQForm({ question_text: '', explanation: '', options: ['', '', '', ''], correctIdx: 0 })
    setEditingQ({})
  }
  const openEditQuestion = (q) => {
    setQForm({
      question_text: q.question_text,
      explanation: q.explanation || '',
      options: q.options.map((o) => o.option_text),
      correctIdx: Math.max(0, q.options.findIndex((o) => o.is_correct)),
      optionIds: q.options.map((o) => o.id),
    })
    setEditingQ(q)
  }
  const setQ = (key) => (e) => setQForm((f) => ({ ...f, [key]: e.target.value }))
  const setOptionText = (i) => (e) =>
    setQForm((f) => ({ ...f, options: f.options.map((o, j) => (j === i ? e.target.value : o)) }))

  const saveQuestion = async (e) => {
    e.preventDefault()
    onError('')
    const texts = qForm.options.map((t) => t.trim())
    if (texts.some((t) => !t)) {
      onError('Mỗi câu hỏi cần đủ 4 phương án (không để trống).')
      return
    }
    try {
      if (editingQ?.id) {
        await listeningApi.updateQuestion(editingQ.id, {
          question_text: qForm.question_text,
          explanation: qForm.explanation,
        })
        for (let i = 0; i < qForm.optionIds.length; i++) {
          await listeningApi.updateOption(qForm.optionIds[i], {
            option_text: texts[i],
            is_correct: i === qForm.correctIdx,
          })
        }
        onNotice('Đã sửa câu hỏi.')
      } else {
        const res = await listeningApi.createQuestion(selectedId, {
          question_text: qForm.question_text,
          explanation: qForm.explanation,
        })
        const qid = res.data.data.id
        for (let i = 0; i < texts.length; i++) {
          await listeningApi.createOption(qid, { option_text: texts[i], is_correct: i === qForm.correctIdx })
        }
        onNotice('Đã thêm câu hỏi mới (4 phương án, 1 đáp án đúng).')
      }
      setEditingQ(null)
      loadQuestions(selectedId)
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không lưu được câu hỏi.'))
    }
  }

  const removeQuestion = async (q) => {
    if (!window.confirm(`Xóa câu hỏi “${q.question_text.slice(0, 60)}…”?`)) return
    try {
      await listeningApi.removeQuestion(q.id)
      onNotice('Đã xóa câu hỏi.')
      loadQuestions(selectedId)
      load()
    } catch (err) {
      onError(apiErrorMessage(err, 'Không xóa được câu hỏi.'))
    }
  }

  const markCorrect = async (q, opt) => {
    try {
      for (const o of q.options) {
        if (o.is_correct !== (o.id === opt.id)) {
          await listeningApi.updateOption(o.id, { is_correct: o.id === opt.id })
        }
      }
      loadQuestions(selectedId)
    } catch (err) {
      onError(apiErrorMessage(err, 'Không đổi được đáp án đúng.'))
    }
  }

  const addOption = async (q) => {
    if (!newOptionText.trim()) return
    try {
      if (newOptionCorrect) {
        for (const o of q.options) {
          if (o.is_correct) await listeningApi.updateOption(o.id, { is_correct: false })
        }
      }
      await listeningApi.createOption(q.id, { option_text: newOptionText.trim(), is_correct: newOptionCorrect })
      setNewOptionText('')
      setNewOptionCorrect(false)
      setAddingOptionFor(null)
      loadQuestions(selectedId)
    } catch (err) {
      onError(apiErrorMessage(err, 'Không thêm được phương án.'))
    }
  }

  const removeOption = async (q, opt) => {
    if (!window.confirm(`Xóa phương án “${opt.option_text}”?`)) return
    try {
      await listeningApi.removeOption(opt.id)
      loadQuestions(selectedId)
    } catch (err) {
      onError(apiErrorMessage(err, 'Không xóa được phương án.'))
    }
  }

  const selectedExercise = items.find((x) => x.id === selectedId)

  return (
    <div>
      <div className="flex justify-end">
        <button
          onClick={() => {
            setForm(EMPTY_LISTENING)
            setEditing({})
          }}
          className={primaryBtn}
        >
          + Thêm bài luyện nghe
        </button>
      </div>

      {loading ? (
        <p className="py-8 text-center text-gray-500 dark:text-gray-400">Đang tải…</p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((e) => (
            <div
              key={e.id}
              className={`bg-white dark:bg-gray-900 border rounded-2xl p-4 ${selectedId === e.id ? 'border-red-400 ring-1 ring-red-300 dark:ring-red-700' : 'border-gray-200 dark:border-gray-700'}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-gray-900 dark:text-gray-50">{e.title}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    {e.total_questions} câu hỏi · Độ khó {DIFFICULTY_LABELS[e.difficulty] || e.difficulty}
                    {' · '}
                    {e.is_active ? 'Đang hiển thị' : 'Đã ẩn'}
                  </p>
                  {e.description && <p className="text-sm text-gray-500 dark:text-gray-400">{e.description}</p>}
                </div>
                <div className="space-x-3">
                  <button onClick={() => selectExercise(e)} className="text-red-600 dark:text-red-400 font-medium hover:underline">
                    Quản lý câu hỏi
                  </button>
                  <button
                    onClick={async () => {
                      // Danh sách public không còn audio_text/transcript (QA-02):
                      // lấy chi tiết đầy đủ qua endpoint admin-only khi mở sửa.
                      try {
                        const res = await listeningApi.getAdmin(e.id)
                        const full = res.data.data || e
                        setForm({ ...EMPTY_LISTENING, ...full, lesson_id: full.lesson_id ?? '' })
                        setEditing(full)
                      } catch (err) {
                        onError(apiErrorMessage(err, 'Không tải được chi tiết bài luyện nghe.'))
                      }
                    }}
                    className="text-red-600 dark:text-red-400 font-medium hover:underline"
                  >
                    Sửa
                  </button>
                  <button onClick={() => removeExercise(e)} className="text-gray-600 dark:text-gray-300 font-medium hover:underline">
                    Xóa
                  </button>
                </div>
              </div>

              {selectedId === e.id && (
                <div className="mt-4 border-t border-gray-100 dark:border-gray-700 pt-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-gray-900 dark:text-gray-50">Câu hỏi của bài “{e.title}”</h3>
                    <button onClick={openAddQuestion} className={primaryBtn}>
                      + Thêm câu hỏi
                    </button>
                  </div>
                  {qLoading ? (
                    <p className="py-4 text-center text-gray-500 dark:text-gray-400">Đang tải câu hỏi…</p>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {questions.map((q, qi) => (
                        <div key={q.id} className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <p className="font-bold text-gray-900 dark:text-gray-50">
                              Câu {qi + 1}. {q.question_text}
                            </p>
                            <div className="space-x-3 text-sm">
                              <button onClick={() => openEditQuestion(q)} className="text-red-600 dark:text-red-400 font-medium hover:underline">
                                Sửa
                              </button>
                              <button onClick={() => removeQuestion(q)} className="text-gray-600 dark:text-gray-300 font-medium hover:underline">
                                Xóa
                              </button>
                            </div>
                          </div>
                          {q.explanation && <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">Giải thích: {q.explanation}</p>}
                          <ul className="mt-2 space-y-1 text-sm">
                            {q.options.map((o) => (
                              <li
                                key={o.id}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${
                                  o.is_correct ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 font-medium' : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200'
                                }`}
                              >
                                <span className="flex-1">
                                  {o.option_text}
                                  {o.is_correct && ' ✓ Đáp án đúng'}
                                </span>
                                {!o.is_correct && (
                                  <button onClick={() => markCorrect(q, o)} className="text-xs text-red-600 dark:text-red-400 hover:underline">
                                    Đặt làm đáp án đúng
                                  </button>
                                )}
                                <button onClick={() => removeOption(q, o)} className="text-xs text-gray-500 dark:text-gray-400 hover:underline">
                                  Xóa
                                </button>
                              </li>
                            ))}
                          </ul>
                          {addingOptionFor === q.id ? (
                            <div className="mt-2 flex flex-wrap gap-2 items-center">
                              <input
                                className={`${inputClass} max-w-xs`}
                                placeholder="Nội dung phương án mới…"
                                value={newOptionText}
                                onChange={(e) => setNewOptionText(e.target.value)}
                              />
                              <label className="flex items-center gap-1 text-sm text-gray-700 dark:text-gray-200">
                                <input type="checkbox" checked={newOptionCorrect} onChange={(e) => setNewOptionCorrect(e.target.checked)} />
                                Là đáp án đúng
                              </label>
                              <button onClick={() => addOption(q)} className={primaryBtn}>
                                Thêm
                              </button>
                              <button onClick={() => setAddingOptionFor(null)} className={secondaryBtn}>
                                Hủy
                              </button>
                            </div>
                          ) : (
                            <button onClick={() => setAddingOptionFor(q.id)} className="mt-2 text-sm text-red-600 dark:text-red-400 font-medium hover:underline">
                              + Thêm phương án
                            </button>
                          )}
                        </div>
                      ))}
                      {questions.length === 0 && <p className="py-4 text-center text-gray-500 dark:text-gray-400">Bài nghe này chưa có câu hỏi nào.</p>}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
          {items.length === 0 && <p className="py-8 text-center text-gray-500 dark:text-gray-400">Chưa có bài luyện nghe nào.</p>}
        </div>
      )}

      {editing && (
        <Modal title={editing.id ? 'Sửa bài luyện nghe' : 'Thêm bài luyện nghe'} onClose={() => setEditing(null)}>
          <form onSubmit={saveExercise} className="space-y-3">
            <Field label="Tên bài *">
              <input className={inputClass} value={form.title} onChange={set('title')} required />
            </Field>
            <Field label="Mô tả">
              <textarea className={inputClass} rows={2} value={form.description || ''} onChange={set('description')} />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Bài học">
                <select className={inputClass} value={form.lesson_id ?? ''} onChange={set('lesson_id')}>
                  <option value="">— Không gắn bài —</option>
                  {lessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Độ khó (1-3)">
                <select className={inputClass} value={form.difficulty} onChange={set('difficulty')}>
                  {Object.entries(DIFFICULTY_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>
                      {v} — {l}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Thứ tự">
                <input type="number" min={0} className={inputClass} value={form.order_number} onChange={set('order_number')} />
              </Field>
            </div>
            <Field label="Đoạn tiếng Nhật để đọc thành tiếng (audio_text) *">
              <textarea
                className={inputClass}
                rows={3}
                value={form.audio_text}
                onChange={set('audio_text')}
                placeholder="VD: すみません、今何時ですか。今、十時です。"
                required
              />
            </Field>
            <Field label="Transcript tiếng Nhật (để trống = giống hệt đoạn nghe)">
              <textarea className={inputClass} rows={3} value={form.transcript_jp} onChange={set('transcript_jp')} />
            </Field>
            <Field label="Transcript Romaji (hiện sau khi nộp bài)">
              <textarea className={inputClass} rows={2} value={form.transcript_romaji || ''} onChange={set('transcript_romaji')} />
            </Field>
            <Field label="Dịch nghĩa tiếng Việt (hiện sau khi nộp bài)">
              <textarea className={inputClass} rows={2} value={form.translation_vi || ''} onChange={set('translation_vi')} />
            </Field>
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
              <input type="checkbox" checked={form.is_active} onChange={set('is_active')} />
              Hiển thị bài luyện nghe
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className={secondaryBtn}>
                Hủy
              </button>
              <button type="submit" className={primaryBtn}>
                Lưu
              </button>
            </div>
          </form>
        </Modal>
      )}

      {editingQ && qForm && (
        <Modal title={editingQ.id ? 'Sửa câu hỏi' : 'Thêm câu hỏi'} onClose={() => setEditingQ(null)}>
          <form onSubmit={saveQuestion} className="space-y-3">
            <Field label="Nội dung câu hỏi *">
              <textarea className={inputClass} rows={2} value={qForm.question_text} onChange={setQ('question_text')} required />
            </Field>
            <Field label="Giải thích (hiện sau khi nộp bài)">
              <textarea className={inputClass} rows={2} value={qForm.explanation} onChange={setQ('explanation')} />
            </Field>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
              4 phương án — chọn 1 đáp án đúng (radio bên phải):
            </p>
            {qForm.options.map((opt, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  className={inputClass}
                  placeholder={`Phương án ${i + 1}`}
                  value={opt}
                  onChange={setOptionText(i)}
                  required
                />
                <label className="flex items-center gap-1 text-sm text-gray-700 dark:text-gray-200 shrink-0" title="Đáp án đúng">
                  <input
                    type="radio"
                    name="correct-option-listening"
                    checked={qForm.correctIdx === i}
                    onChange={() => setQForm((f) => ({ ...f, correctIdx: i }))}
                  />
                  Đúng
                </label>
              </div>
            ))}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingQ(null)} className={secondaryBtn}>
                Hủy
              </button>
              <button type="submit" className={primaryBtn}>
                Lưu
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
