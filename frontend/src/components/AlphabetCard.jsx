import { useState } from 'react'
import { SPEECH_ERROR_MESSAGE, speakWithFeedback } from '../utils/speech'

// Mot o chu cai: chu to, romaji, goi y doc. Bam de nghe phat am (Web Speech API).
export default function AlphabetCard({ item, showRomaji, selected, onSelect }) {
  const [speaking, setSpeaking] = useState(false)
  const [speechError, setSpeechError] = useState('')

  const handleClick = () => {
    onSelect?.(item)
    setSpeechError('')
    // speak truoc, setSpeaking sau: neu bam nhanh, luot doc cu bi thay the
    // se bao onEnd ngay trong speakWithFeedback; dat trang thai sau de
    // onEnd cua luot cu khong tat nham chi bao cua luot moi (QA-09).
    const message = speakWithFeedback(item.character, {
      onEnd: () => setSpeaking(false),
      onError: () => {
        setSpeaking(false)
        setSpeechError((prev) => prev || SPEECH_ERROR_MESSAGE)
      },
    })
    setSpeechError(message)
    // Thong bao loi that (khong ho tro / rong) thi khong dang doc;
    // canh bao thieu giong Nhat thi van dang thu doc.
    setSpeaking(!(message && !message.startsWith('Máy chưa có giọng')))
  }

  return (
    <button
      onClick={handleClick}
      className={`rounded-2xl border p-3 text-center transition hover:shadow-md hover:-translate-y-0.5 ${
        selected ? 'border-red-500 bg-red-50 dark:bg-red-950 ring-2 ring-red-200 dark:ring-red-800' : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900'
      }`}
    >
      <span className="block text-4xl font-bold text-gray-900 dark:text-gray-50">{item.character}</span>
      <span className="block mt-1 text-sm font-medium text-red-700 dark:text-red-300">
        {showRomaji ? item.romaji : '•••'}
      </span>
      {item.meaning_vi && <span className="block text-xs text-gray-500 dark:text-gray-400">{item.meaning_vi}</span>}
      {speaking && <span className="block text-xs text-red-600 dark:text-red-400 mt-1">🔊 Đang đọc…</span>}
      {speechError && <span className="block text-xs text-amber-700 dark:text-amber-300 mt-1">{speechError}</span>}
    </button>
  )
}
