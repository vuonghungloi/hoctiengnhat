// Phat am tieng Nhat bang Web Speech API co san trong trinh duyet.
// Khong can file am thanh, khong can goi server. Tra ve false neu trinh duyet khong ho tro.
//
// Luyen nghe dung chung ham nay: doc audio_text (cau / doan hoi thoai tieng
// Nhat) voi toc do cham mac dinh 0.7 de nguoi moi hoc nghe kip. Co them
// tam dung / tiep tuc / dung han de dieu khien bai nghe nhu trinh phat nhac.
//
// Bon van de cua Web Speech API duoc xu ly o day:
// 1. getVoices() tren Chrome thuong tra rong o lan goi dau (giong tai bat
//    dong bo) -> tai truoc khi module duoc import, nghe su kien
//    "voiceschanged" va cache giong tieng Nhat.
// 2. Chrome tu dung doc sau khoang 15 giay voi cau dai -> tach van ban theo
//    dau cau (。！？) thanh nhieu utterance xep hang, kem keepalive goi
//    resume() dinh ky khi dang doc (tru khi nguoi dung chu dong tam dung).
// 3. Nguoi goi can biet khi doc xong / loi de tat chi bao "Dang doc..."
//    -> speakJapanese nhan them callback onEnd / onError (khong bat buoc,
//    cac cho goi cu khong truyen van chay nhu truoc).
// 4. Chrome co the cat mat dau cau neu speak() ngay sau cancel() trong
//    cung mot tick (vd わたし chi nghe con "shi") -> cho ~90ms sau cancel
//    moi speak, co speechGeneration chan luot doc cu / nut dung thang.

export const SPEECH_UNSUPPORTED_MESSAGE =
  'Trình duyệt của bạn không hỗ trợ phát âm (Web Speech API). Hãy thử Chrome hoặc Edge.'

export const SPEECH_NO_JAPANESE_VOICE_MESSAGE =
  'Máy chưa có giọng đọc tiếng Nhật nên phát âm có thể sai hoặc không ra tiếng. ' +
  'Hãy dùng Chrome hoặc Edge, và cài giọng tiếng Nhật trong Windows: ' +
  'Settings > Time & language > Speech > Add voices, chọn Japanese.'

export const SPEECH_EMPTY_MESSAGE = 'Chưa có nội dung tiếng Nhật để phát âm.'

export const SPEECH_ERROR_MESSAGE =
  'Không phát được âm thanh. Hãy kiểm tra loa/âm lượng, dùng Chrome hoặc Edge, ' +
  'và cài giọng tiếng Nhật trong Windows: Settings > Time & language > Speech > Add voices (Japanese).'

let cachedJapaneseVoice = null
// Da biet danh sach giong chua? getVoices() tra rong luc dau khong co
// nghia la may khong co giong Nhat (giong tai bat dong bo), nen chi canh
// bao thieu giong khi da biet chac danh sach giong.
let voicesKnown = false
let keepaliveTimer = null
let pausedByUser = false
// Tang moi lan bat dau/dung doc de su kien onend/onerror cua luot doc cu
// (bi cancel) khong tat nham trang thai cua luot doc moi.
let speechGeneration = 0
// Luot doc dang cho sau cancel() (chua speak). pendingStart giu lai de
// tam dung trong cua so cho van co tac dung, tiep tuc thi doc tiep.
let pendingSpeakTimer = null
let pendingStart = null
// Callback cua luot doc hien tai. Khi luot doc bi thay the (bam nhanh sang
// the khac / phat lai) hoac bi dung han, nguoi goi cu phai duoc bao qua
// onEnd de tat chi bao "Dang doc..." — neu khong, the cu ket trang thai
// dang doc mai mai vi utterance cua no bi cancel khong bao onend (QA-09).
let activeSpeech = null

function notifySuperseded() {
  if (activeSpeech && !activeSpeech.done) {
    activeSpeech.done = true
    activeSpeech.onEnd?.()
  }
  activeSpeech = null
}

const SPEAK_DELAY_AFTER_CANCEL_MS = 90

function clearPendingSpeak() {
  if (pendingSpeakTimer !== null) {
    clearTimeout(pendingSpeakTimer)
    pendingSpeakTimer = null
  }
  pendingStart = null
}

export function speechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

function refreshJapaneseVoice() {
  if (!speechSupported()) return null
  const voices = window.speechSynthesis.getVoices() || []
  if (voices.length === 0) return cachedJapaneseVoice
  voicesKnown = true
  const normalizeLang = (v) => (v.lang || '').toLowerCase().replace('_', '-')
  const japaneseVoices = voices.filter((v) => normalizeLang(v).startsWith('ja'))
  // Uu tien giong ja-JP cai san tren may (localService), sau do ja-JP bat
  // ky, roi moi den giong tieng Nhat khac.
  cachedJapaneseVoice =
    japaneseVoices.find((v) => normalizeLang(v) === 'ja-jp' && v.localService) ||
    japaneseVoices.find((v) => normalizeLang(v) === 'ja-jp') ||
    japaneseVoices.find((v) => v.localService) ||
    japaneseVoices[0] ||
    null
  return cachedJapaneseVoice
}

/** May co giong tieng Nhat khong? null = chua biet (giong chua tai xong). */
export function japaneseVoiceAvailable() {
  if (!speechSupported()) return false
  if (refreshJapaneseVoice()) return true
  return voicesKnown ? false : null
}

// Tai truoc danh sach giong ngay khi module duoc import (app khoi dong),
// va cap nhat cache khi trinh duyet tai xong giong.
if (speechSupported()) {
  refreshJapaneseVoice()
  if (typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', refreshJapaneseVoice)
  } else {
    window.speechSynthesis.onvoiceschanged = refreshJapaneseVoice
  }
}

function stopKeepalive() {
  if (keepaliveTimer !== null) {
    clearInterval(keepaliveTimer)
    keepaliveTimer = null
  }
}

function startKeepalive(generation) {
  stopKeepalive()
  keepaliveTimer = setInterval(() => {
    if (generation !== speechGeneration || !speechSupported()) {
      stopKeepalive()
      return
    }
    const synth = window.speechSynthesis
    if (!synth.speaking && !synth.paused) {
      stopKeepalive()
      return
    }
    // Chong loi Chrome tu dung sau ~15s. Khong resume khi nguoi dung
    // chu dong bam tam dung (luyen nghe).
    if (!pausedByUser) synth.resume()
  }, 5000)
}

// Tach theo dau ket thuc cau tieng Nhat, giu lai dau cau trong tung doan.
function splitSentences(text) {
  const parts = text.match(/[^。！？]+[。！？]?/g) || [text]
  return parts.map((p) => p.trim()).filter(Boolean)
}

export function speakJapanese(text, { rate = 0.8, onEnd, onError } = {}) {
  if (!text || !speechSupported()) {
    onError?.()
    return false
  }
  const synth = window.speechSynthesis
  // Bao cho luot doc truoc (neu co) la da ket thuc truoc khi thay the.
  notifySuperseded()
  const generation = ++speechGeneration
  activeSpeech = { generation, onEnd, onError, done: false }
  pausedByUser = false
  stopKeepalive()
  clearPendingSpeak()
  synth.cancel()
  // Neu luot doc truoc dang bi tam dung, bo trang thai pause de luot moi
  // khong bi ket im lang.
  if (synth.paused) synth.resume()

  const startSpeaking = () => {
    if (generation !== speechGeneration) return
    pendingSpeakTimer = null
    pendingStart = null
    // Lay giong o thoi diem doc that (giong co the vua tai xong trong
    // luc cho sau cancel).
    const voice = refreshJapaneseVoice() || cachedJapaneseVoice
    const sentences = splitSentences(text)
    let remaining = sentences.length
    let finished = false
    const finish = (isError) => {
      if (finished || generation !== speechGeneration) return
      remaining -= 1
      if (remaining > 0) return
      finished = true
      stopKeepalive()
      if (activeSpeech?.generation === generation) activeSpeech.done = true
      if (isError) onError?.()
      else onEnd?.()
    }

    sentences.forEach((sentence) => {
      const utterance = new SpeechSynthesisUtterance(sentence)
      // Khong co giong Nhat van thu doc voi lang ja-JP (trinh duyet tu chon
      // giong theo ngon ngu neu co), khong im lang bo qua.
      utterance.lang = 'ja-JP'
      utterance.rate = rate
      utterance.pitch = 1
      utterance.volume = 1
      if (voice) utterance.voice = voice
      utterance.onend = () => finish(false)
      utterance.onerror = (event) => {
        // Bi cancel boi luot doc moi / nut dung: khong bao loi.
        if (event?.error === 'canceled' || event?.error === 'interrupted') {
          if (generation === speechGeneration) finish(false)
          return
        }
        finish(true)
      }
      synth.speak(utterance)
    })
    startKeepalive(generation)
  }

  // KHONG speak ngay sau cancel() trong cung mot tick: Chrome co the cat
  // mat dau cau (わたし chi con nghe "shi"). Cho mot nhip ngan, van co
  // generation + pendingStart de bam nhanh / dung / tam dung thang.
  pendingStart = startSpeaking
  pendingSpeakTimer = setTimeout(() => {
    pendingSpeakTimer = null
    if (generation !== speechGeneration) return
    // Nguoi dung da bam tam dung trong luc cho: giu pendingStart lai,
    // resumeSpeech() se kich hoat doc.
    if (pausedByUser) return
    startSpeaking()
  }, SPEAK_DELAY_AFTER_CANCEL_MS)
  return true
}

/**
 * Doc tieng Nhat va tra ve thong bao hien cho nguoi dung ('' = khong co
 * van de). Van thu doc ke ca khi chua co giong Nhat, nhung kem canh bao
 * huong dan cai giong tren Windows de nguoi dung biet cach kiem tra.
 */
export function speakWithFeedback(text, options = {}) {
  if (!text || !String(text).trim()) return SPEECH_EMPTY_MESSAGE
  if (!speechSupported()) return SPEECH_UNSUPPORTED_MESSAGE
  const hasJapaneseVoice = japaneseVoiceAvailable()
  const ok = speakJapanese(text, options)
  if (!ok) return SPEECH_ERROR_MESSAGE
  return hasJapaneseVoice === false ? SPEECH_NO_JAPANESE_VOICE_MESSAGE : ''
}

/** Phat bai nghe: toc do cham 0.7 mac dinh (nguoi moi hoc nghe kip). */
export function playListening(text, { rate = 0.7, onEnd, onError } = {}) {
  return speakJapanese(text, { rate, onEnd, onError })
}

/** Tam dung phat am (neu dang doc hoac dang cho doc sau cancel). */
export function pauseSpeech() {
  if (!speechSupported()) return false
  // Dang trong cua so cho ~90ms sau cancel: chua speak nhung van phai
  // ghi nhan tam dung de timer khong tu doc khi nguoi dung da bam dung.
  if (pendingStart) {
    pausedByUser = true
    return true
  }
  if (window.speechSynthesis.speaking) {
    pausedByUser = true
    window.speechSynthesis.pause()
    return true
  }
  return false
}

/** Tiep tuc phat am sau khi tam dung. */
export function resumeSpeech() {
  if (!speechSupported()) return false
  if (pendingStart && pausedByUser) {
    pausedByUser = false
    // Timer cho sau cancel van con: de timer tu doc dung nhip, khong doc
    // som hon (tranh lai loi cat dau cau). Timer da het ma van chua doc
    // (tam dung trong luc cho) thi kich hoat ngay.
    if (pendingSpeakTimer === null) pendingStart()
    return true
  }
  if (window.speechSynthesis.paused) {
    pausedByUser = false
    window.speechSynthesis.resume()
    return true
  }
  return false
}

/** Dung phat am han (va tat keepalive). */
export function stopSpeech() {
  // Dung han cung bao onEnd cho nguoi goi dang cho, de trang thai nut
  // (Dang phat / Dang doc...) reset ke ca khi nguoi goi quen tu reset.
  notifySuperseded()
  speechGeneration += 1
  pausedByUser = false
  stopKeepalive()
  clearPendingSpeak()
  if (speechSupported()) {
    window.speechSynthesis.cancel()
    return true
  }
  return false
}
