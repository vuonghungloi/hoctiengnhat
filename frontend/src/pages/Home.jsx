import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { alphabetApi, examApi, grammarApi, kanjiApi, lessonApi, listeningApi, vocabularyApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

export default function Home() {
  const { user } = useAuth()
  const [counts, setCounts] = useState({ lessons: null, alphabets: null, vocabulary: null, grammar: null, kanji: null, exams: null, listening: null })
  const [error, setError] = useState('')

  // So lieu that tu API de hien o hero.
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
          lessons: l.data.meta?.total ?? l.data.data?.length ?? 0,
          alphabets: a.data.meta?.total ?? a.data.data?.length ?? 0,
          vocabulary: v.data.meta?.total ?? v.data.data?.length ?? 0,
          grammar: g.data.meta?.total ?? g.data.data?.length ?? 0,
          kanji: k.data.meta?.total ?? k.data.data?.length ?? 0,
          exams: e.data.meta?.total ?? e.data.data?.length ?? 0,
          listening: li.data.meta?.total ?? li.data.data?.length ?? 0,
        })
      })
      .catch(() => setError('Không tải được số liệu. Hãy chắc backend đang chạy ở port 5000.'))
  }, [])

  const cards = [
    {
      to: '/alphabets',
      icon: 'あ',
      title: 'Bảng chữ cái',
      desc: 'Học Hiragana và Katakana gồm chữ cơ bản, âm đục, âm bán đục và âm ghép; bấm từng chữ để nghe phát âm.',
    },
    {
      to: '/vocabulary',
      icon: '単',
      title: 'Từ vựng N5',
      desc: 'Flashcard từ vựng có ví dụ tiếng Nhật, Romaji và nghĩa tiếng Việt.',
    },
    {
      to: '/grammar',
      icon: '文',
      title: 'Ngữ pháp N5',
      desc: 'Mẫu câu cơ bản, giải thích tiếng Việt và ví dụ nghe được.',
    },
    {
      to: '/kanji',
      icon: '漢',
      title: 'Kanji N5',
      desc: 'Hán tự cơ bản: âm On, âm Kun, số nét và ví dụ minh họa.',
    },
    {
      to: '/lessons',
      icon: '本',
      title: 'Bài học',
      desc: 'Bài học theo chủ đề: chào hỏi, gia đình, số đếm và thời gian.',
    },
    {
      to: '/exams',
      icon: '試',
      title: 'Thi thử N5',
      desc: 'Đề thi trắc nghiệm 20 câu, bấm giờ, chấm điểm tự động kèm giải thích.',
    },
    {
      to: '/advanced',
      icon: '進',
      title: 'Nâng cao N4–N1',
      desc: 'Học tiếp sau N5: từ vựng, ngữ pháp và Kanji theo từng cấp độ JLPT N4, N3, N2, N1.',
    },
    {
      to: '/listening',
      icon: '聴',
      title: 'Luyện nghe N5',
      desc: 'Nghe đoạn hội thoại tiếng Nhật, trả lời câu hỏi nghe hiểu, xem transcript sau khi nộp bài.',
    },
  ]

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-red-600 to-rose-500 text-white rounded-3xl px-6 py-12 md:px-12 md:py-16">
        <h1 className="text-3xl md:text-5xl font-bold leading-tight">
          Học tiếng Nhật N5 – N1
          <br />
          <span className="text-red-100">từ con số 0</span>
        </h1>
        <p className="mt-4 text-lg text-red-100 max-w-xl">
          Bảng chữ cái, từ vựng và bài học cơ bản cho người mới bắt đầu — học từng chữ, nghe phát
          âm, ôn bằng flashcard.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/alphabets" className="px-5 py-3 rounded-xl bg-white dark:bg-gray-900 text-red-700 dark:text-red-300 font-semibold hover:bg-red-50 dark:hover:bg-red-950">
            Bắt đầu với Hiragana →
          </Link>
          {!user && (
            <Link
              to="/register"
              className="px-5 py-3 rounded-xl border border-white/60 font-semibold hover:bg-white/10"
            >
              Đăng ký miễn phí
            </Link>
          )}
        </div>
        <div className="mt-8 grid grid-cols-3 sm:grid-cols-7 gap-4 max-w-3xl">
          {[
            { label: 'Bài học', value: counts.lessons },
            { label: 'Chữ cái', value: counts.alphabets },
            { label: 'Từ vựng', value: counts.vocabulary },
            { label: 'Ngữ pháp', value: counts.grammar },
            { label: 'Kanji', value: counts.kanji },
            { label: 'Đề thi', value: counts.exams },
            { label: 'Bài nghe', value: counts.listening },
          ].map((s) => (
            <div key={s.label} className="bg-white/15 rounded-2xl px-4 py-3">
              <p className="text-2xl md:text-3xl font-bold">{s.value ?? '…'}</p>
              <p className="text-sm text-red-100">{s.label}</p>
            </div>
          ))}
        </div>
        {error && <p className="mt-4 text-sm bg-red-800/50 rounded-lg px-3 py-2">{error}</p>}
      </section>

      {/* Cards dieu huong */}
      <section className="mt-8 grid md:grid-cols-3 gap-4">
        {cards.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md hover:-translate-y-0.5 transition"
          >
            <span className="text-4xl">{c.icon}</span>
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-50 mt-3">{c.title}</h2>
            <p className="text-gray-600 dark:text-gray-300 mt-1">{c.desc}</p>
            <span className="inline-block mt-3 text-red-600 dark:text-red-400 font-medium text-sm">Mở ngay →</span>
          </Link>
        ))}
      </section>

      {/* Huong dan nhanh */}
      <section className="mt-8 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-50">Học như thế nào?</h2>
        <ol className="mt-3 space-y-2 text-gray-700 dark:text-gray-200 list-decimal list-inside">
          <li>Học bảng chữ cái Hiragana trước, mỗi chữ bấm để nghe cách đọc.</li>
          <li>Học từ vựng bằng flashcard: xem tiếng Nhật, đoán nghĩa, rồi lật thẻ kiểm tra.</li>
          <li>Ôn lại theo bài học, rồi làm đề thi thử N5 có bấm giờ và chấm điểm tự động.</li>
        </ol>
      </section>
    </div>
  )
}
