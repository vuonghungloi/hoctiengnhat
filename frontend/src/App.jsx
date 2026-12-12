import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import Navbar from './components/Navbar'
import { AdminRoute, ProtectedRoute } from './components/ProtectedRoute'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import AlphabetPage from './pages/AlphabetPage'
import VocabularyPage from './pages/VocabularyPage'
import GrammarPage from './pages/GrammarPage'
import KanjiPage from './pages/KanjiPage'
import LessonsPage from './pages/LessonsPage'
import LessonDetail from './pages/LessonDetail'
import ExamsPage from './pages/ExamsPage'
import ExamTakePage from './pages/ExamTakePage'
import ExamHistoryPage from './pages/ExamHistoryPage'
import ExamAttemptDetailPage from './pages/ExamAttemptDetailPage'
import ProgressPage from './pages/ProgressPage'
import FavoritesPage from './pages/FavoritesPage'
import ProfilePage from './pages/ProfilePage'
import ListeningPage from './pages/ListeningPage'
import ListeningTakePage from './pages/ListeningTakePage'
import ListeningHistoryPage from './pages/ListeningHistoryPage'
import AdminPage from './pages/AdminPage'
import AdvancedPage from './pages/AdvancedPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 md:py-8">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/alphabets" element={<AlphabetPage />} />
              <Route path="/vocabulary" element={<VocabularyPage />} />
              <Route path="/grammar" element={<GrammarPage />} />
              <Route path="/kanji" element={<KanjiPage />} />
              <Route path="/lessons" element={<LessonsPage />} />
              <Route path="/advanced" element={<AdvancedPage />} />
              <Route path="/lessons/:id" element={<LessonDetail />} />
              <Route path="/exams" element={<ExamsPage />} />
              <Route path="/listening" element={<ListeningPage />} />
              <Route
                path="/listening/:id"
                element={
                  <ProtectedRoute>
                    <ListeningTakePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/listening/history"
                element={
                  <ProtectedRoute>
                    <ListeningHistoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/exams/:id/take"
                element={
                  <ProtectedRoute>
                    <ExamTakePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/exams/history"
                element={
                  <ProtectedRoute>
                    <ExamHistoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/exams/history/:attemptId"
                element={
                  <ProtectedRoute>
                    <ExamAttemptDetailPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/progress"
                element={
                  <ProtectedRoute>
                    <ProgressPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/favorites"
                element={
                  <ProtectedRoute>
                    <FavoritesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminPage />
                  </AdminRoute>
                }
              />
              <Route
                path="*"
                element={
                  <div className="text-center py-16">
                    <h1 className="text-2xl font-bold">Không tìm thấy trang (404)</h1>
                    <p className="text-gray-600 dark:text-gray-300 mt-2">Đường dẫn bạn vừa mở không tồn tại.</p>
                  </div>
                }
              />
            </Routes>
          </main>
          <footer className="border-t border-red-100 dark:border-red-900 bg-white dark:bg-gray-900">
            <div className="max-w-6xl mx-auto px-4 py-4 text-sm text-gray-500 dark:text-gray-400 flex flex-wrap gap-2 justify-between">
              <span>Japanese N5 Learning — Học tiếng Nhật cơ bản (MVP)</span>
              <span>Phát âm dùng Web Speech API · Dữ liệu từ API Flask</span>
            </div>
          </footer>
        </div>
      </AuthProvider>
    </BrowserRouter>
  )
}
