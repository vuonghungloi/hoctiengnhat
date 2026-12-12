import { useState } from 'react'
import { speakWithFeedback } from '../utils/speech'

// Flashcard 1 tu: mat truoc tieng Nhat + hiragana, bam de lat xem romaji + nghia + vi du.
export default function Flashcard({ word, flipped, onFlip, showRomaji }) {
  const [speechError, setSpeechError] = useState('')
  if (!word) return null
  return (
    <div
      onClick={onFlip}
      className={`cursor-pointer select-none [perspective:1000px] ${flipped ? 'flashcard-flipped' : ''}`}
      role="button"
      aria-label="Lật thẻ"
    >
      <div className="flashcard-inner relative h-80">
        {/* Mat truoc */}
        <div className="flashcard-face absolute inset-0 rounded-3xl bg-white dark:bg-gray-900 border border-red-100 dark:border-red-900 shadow-lg flex flex-col items-center justify-center p-6">
          <span className="text-xs font-medium text-red-600 dark:text-red-400 uppercase tracking-wide">
            {word.word_type || 'Từ vựng N5'}
          </span>
          <span className="text-6xl font-bold text-gray-900 dark:text-gray-50 mt-3">{word.japanese}</span>
          <span className="text-2xl text-gray-600 dark:text-gray-300 mt-2">{word.hiragana}</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setSpeechError(speakWithFeedback(word.hiragana || word.japanese))
            }}
            className="mt-4 px-4 py-2 rounded-full bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 text-sm font-medium hover:bg-red-100 dark:hover:bg-red-900"
          >
            🔊 Nghe phát âm
          </button>
          {speechError && (
            <p className="mt-3 text-sm text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">{speechError}</p>
          )}
          <span className="mt-4 text-sm text-gray-400 dark:text-gray-500">Bấm vào thẻ để xem nghĩa →</span>
        </div>
        {/* Mat sau */}
        <div className="flashcard-face flashcard-back absolute inset-0 rounded-3xl bg-red-600 text-white shadow-lg flex flex-col items-center justify-center p-6 text-center">
          <span className="text-3xl font-bold">{showRomaji ? word.romaji : word.hiragana}</span>
          <span className="text-2xl font-semibold mt-2">{word.meaning_vi}</span>
          {word.example_jp && (
            <div className="mt-4 text-sm bg-white/15 rounded-xl p-3 w-full">
              <p className="text-base">{word.example_jp}</p>
              {word.example_romaji && <p className="opacity-80 mt-1">{word.example_romaji}</p>}
              {word.example_vi && <p className="opacity-90 mt-1">{word.example_vi}</p>}
            </div>
          )}
          <span className="mt-4 text-sm text-white/70">Bấm vào thẻ để lật lại ←</span>
        </div>
      </div>
    </div>
  )
}
