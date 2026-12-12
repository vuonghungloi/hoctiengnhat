import axios from 'axios'

// URL API chi lay tu bien moi truong, khong hard-code trong component.
// Mac dinh: backend Flask chay local o port 5000.
export const API_URL = import.meta.env?.VITE_API_URL || 'http://127.0.0.1:5000/api/v1'

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
})

// Gan Bearer token (luu o localStorage khi dang nhap) vao moi request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('n5_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Trang public: khach chua dang nhap van xem duoc. Token het han o cac
// trang nay chi xoa session lang le, KHONG day ve /login (QA-08: dang xem
// trang chu/tu vung ma bi vang sang dang nhap rat kho chiu).
const PUBLIC_PATHS = [
  '/',
  '/login',
  '/register',
  '/alphabets',
  '/vocabulary',
  '/grammar',
  '/kanji',
  '/lessons',
  '/advanced',
  '/exams',
  '/listening',
]

export function isPublicPath(pathname) {
  if (PUBLIC_PATHS.includes(pathname)) return true
  // Chi tiet bai hoc xem public; cac trang con lai (lam bai, lich su,
  // ho so, tien do, yeu thich, quan tri, nghe chi tiet) can dang nhap.
  return /^\/lessons\/[^/]+$/.test(pathname)
}

/**
 * 401 co nen dua ve /login khong?
 * - /auth/me: khong — AuthContext tu xoa user, ProtectedRoute se chuyen
 *   huong neu trang hien tai can dang nhap; trang public o yen.
 * - /auth/login, /auth/register: khong — 401 o day la sai mat khau.
 * - Trang public: khong. Trang can dang nhap: co.
 */
export function shouldRedirectOn401(pathname, requestUrl = '') {
  if (/\/auth\/(me|login|register)\b/.test(requestUrl)) return false
  return !isPublicPath(pathname)
}

// 401 -> token het han / khong hop le: xoa session; chi dua ve trang dang
// nhap khi dang o trang can dang nhap.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      const hadToken = Boolean(localStorage.getItem('n5_token'))
      localStorage.removeItem('n5_token')
      localStorage.removeItem('n5_user')
      // Bao AuthContext xoa user trong state de Navbar cap nhat ngay,
      // khong phai tai lai trang.
      if (hadToken) window.dispatchEvent(new Event('n5:auth-expired'))
      if (shouldRedirectOn401(window.location.pathname, err.config?.url || '')) {
        window.location.href = '/login'
      } else if (
        // Dang o trang public ma request GET bi 401 chi vi kem token het
        // han: thu lai 1 lan khong token de noi dung public van tai duoc,
        // thay vi hien loi cho den khi nguoi dung tai lai trang.
        hadToken &&
        err.config &&
        !err.config._retriedWithoutToken &&
        (err.config.method || 'get').toLowerCase() === 'get' &&
        !/\/auth\//.test(err.config.url || '')
      ) {
        err.config._retriedWithoutToken = true
        if (err.config.headers) delete err.config.headers.Authorization
        return api(err.config)
      }
    }
    return Promise.reject(err)
  },
)

/** Lay thong bao loi tieng Viet tu backend ({error}) de hien cho nguoi dung. */
export function apiErrorMessage(err, fallback = 'Có lỗi xảy ra, vui lòng thử lại.') {
  return err?.response?.data?.error || err?.message || fallback
}

// --- Auth ---
export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
}

// --- Ho so / doi mat khau (can JWT) ---
// User model khong co truong avatar nen khong co chuc nang upload anh dai dien.
export const userApi = {
  updateProfile: (payload) => api.put('/users/profile', payload),
  changePassword: (payload) => api.put('/users/password', payload),
}

// --- Bai hoc (GET public, ghi chi admin) ---
export const lessonApi = {
  list: (params = {}) => api.get('/lessons', { params }),
  get: (id) => api.get(`/lessons/${id}`),
  create: (payload) => api.post('/lessons', payload),
  update: (id, payload) => api.put(`/lessons/${id}`, payload),
  remove: (id) => api.delete(`/lessons/${id}`),
}

// --- Bang chu cai (GET public, ghi chi admin) ---
export const alphabetApi = {
  list: (params = {}) => api.get('/alphabets', { params }),
  get: (id) => api.get(`/alphabets/${id}`),
  create: (payload) => api.post('/alphabets', payload),
  update: (id, payload) => api.put(`/alphabets/${id}`, payload),
  remove: (id) => api.delete(`/alphabets/${id}`),
}

// --- Tu vung (GET public, ghi chi admin) ---
export const vocabularyApi = {
  list: (params = {}) => api.get('/vocabulary', { params }),
  get: (id) => api.get(`/vocabulary/${id}`),
  create: (payload) => api.post('/vocabulary', payload),
  update: (id, payload) => api.put(`/vocabulary/${id}`, payload),
  remove: (id) => api.delete(`/vocabulary/${id}`),
}

// --- Ngu phap (GET public, ghi chi admin) ---
export const grammarApi = {
  list: (params = {}) => api.get('/grammar', { params }),
  get: (id) => api.get(`/grammar/${id}`),
  create: (payload) => api.post('/grammar', payload),
  update: (id, payload) => api.put(`/grammar/${id}`, payload),
  remove: (id) => api.delete(`/grammar/${id}`),
}

// --- Kanji (GET public, ghi chi admin) ---
export const kanjiApi = {
  list: (params = {}) => api.get('/kanji', { params }),
  get: (id) => api.get(`/kanji/${id}`),
  create: (payload) => api.post('/kanji', payload),
  update: (id, payload) => api.put(`/kanji/${id}`, payload),
  remove: (id) => api.delete(`/kanji/${id}`),
}

// --- De thi thu N5 (xem danh sach public; lam bai + lich su can JWT; quan ly chi admin) ---
export const examApi = {
  list: (params = {}) => api.get('/exams', { params }),
  get: (id) => api.get(`/exams/${id}`),
  start: (id) => api.post(`/exams/${id}/start`),
  submit: (id, payload) => api.post(`/exams/${id}/submit`, payload),
  history: (params = {}) => api.get('/exams/history', { params }),
  getAttempt: (attemptId) => api.get(`/exams/history/${attemptId}`),
  create: (payload) => api.post('/exams', payload),
  update: (id, payload) => api.put(`/exams/${id}`, payload),
  remove: (id) => api.delete(`/exams/${id}`),
  listQuestions: (examId, params = {}) => api.get(`/exams/${examId}/questions`, { params }),
  createQuestion: (examId, payload) => api.post(`/exams/${examId}/questions`, payload),
  updateQuestion: (questionId, payload) => api.put(`/exams/questions/${questionId}`, payload),
  removeQuestion: (questionId) => api.delete(`/exams/questions/${questionId}`),
  createOption: (questionId, payload) => api.post(`/exams/questions/${questionId}/options`, payload),
  updateOption: (optionId, payload) => api.put(`/exams/options/${optionId}`, payload),
  removeOption: (optionId) => api.delete(`/exams/options/${optionId}`),
}

// --- Tien do hoc + tu yeu thich + lich su hoc (can JWT, du lieu cua chinh minh) ---
export const progressApi = {
  overview: () => api.get('/progress'),
  update: (payload) => api.post('/progress', payload),
  complete: (lessonId, payload = {}) => api.post(`/progress/${lessonId}/complete`, payload),
  favorites: (params = {}) => api.get('/favorites', { params }),
  addFavorite: (vocabularyId) => api.post('/favorites', { vocabulary_id: vocabularyId }),
  removeFavorite: (vocabularyId) => api.delete(`/favorites/${vocabularyId}`),
  favoriteStatus: (vocabularyId) => api.get(`/favorites/${vocabularyId}/status`),
  history: (params = {}) => api.get('/history', { params }),
}

// --- Lich su hoc: ghi phien hoc thu cong ---
export const historyApi = {
  list: (params = {}) => api.get('/history', { params }),
  create: (payload) => api.post('/history', payload),
}

// --- Luyen nghe N5 (xem danh sach public; nghe + lich su can JWT; quan ly chi admin) ---
// Am thanh: khong co file mp3 — frontend doc audio_text bang Web Speech API.
export const listeningApi = {
  list: (params = {}) => api.get('/listening', { params }),
  get: (id) => api.get(`/listening/${id}`),
  getAdmin: (id) => api.get(`/listening/admin/${id}`),
  submit: (id, payload) => api.post(`/listening/${id}/submit`, payload),
  history: (params = {}) => api.get('/listening/history', { params }),
  getAttempt: (attemptId) => api.get(`/listening/history/${attemptId}`),
  create: (payload) => api.post('/listening', payload),
  update: (id, payload) => api.put(`/listening/${id}`, payload),
  remove: (id) => api.delete(`/listening/${id}`),
  listQuestions: (exerciseId, params = {}) => api.get(`/listening/${exerciseId}/questions`, { params }),
  createQuestion: (exerciseId, payload) => api.post(`/listening/${exerciseId}/questions`, payload),
  updateQuestion: (questionId, payload) => api.put(`/listening/questions/${questionId}`, payload),
  removeQuestion: (questionId) => api.delete(`/listening/questions/${questionId}`),
  createOption: (questionId, payload) => api.post(`/listening/questions/${questionId}/options`, payload),
  updateOption: (optionId, payload) => api.put(`/listening/options/${optionId}`, payload),
  removeOption: (optionId) => api.delete(`/listening/options/${optionId}`),
}

export default api
