import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

// Chan trang can dang nhap. Khi dang tai session thi doi, khong day ve login voi.
export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <p className="text-center py-16 text-gray-500 dark:text-gray-400">Đang tải…</p>
  if (!user) return <Navigate to="/login" replace />
  return children
}

// Chan trang admin: chi ADMIN duoc vao, USER thuong thay thong bao 403 ro rang.
export function AdminRoute({ children }) {
  const { user, loading, isAdmin } = useAuth()
  if (loading) return <p className="text-center py-16 text-gray-500 dark:text-gray-400">Đang tải…</p>
  if (!user) return <Navigate to="/login" replace />
  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center">
        <p className="text-5xl mb-4">⛔</p>
        <h1 className="text-xl font-bold mb-2">Không có quyền truy cập (403)</h1>
        <p className="text-gray-600 dark:text-gray-300">Trang quản trị chỉ dành cho tài khoản ADMIN.</p>
      </div>
    )
  }
  return children
}
