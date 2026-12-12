import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const linkClass = ({ isActive }) =>
  `px-3 py-2 rounded-lg text-sm font-medium ${
    isActive ? 'bg-red-600 text-white' : 'text-gray-700 dark:text-gray-200 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-700 dark:hover:text-red-300'
  }`

// Nut chuyen giao dien sang/toi. Trang thai ban dau lay tu class .dark
// ma script trong index.html da dat truoc khi ve trang; lua chon duoc
// luu vao localStorage ('theme') de lan sau giu nguyen.
function ThemeToggle({ dark, onToggle, className = '' }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
      title={dark ? 'Giao diện sáng' : 'Giao diện tối'}
      className={`p-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 ${className}`}
    >
      {dark ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
    </button>
  )
}

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const [dark, setDark] = useState(
    () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark'),
  )

  const toggleTheme = () => {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle('dark', next)
    document.documentElement.style.colorScheme = next ? 'dark' : 'light'
    document.documentElement.style.backgroundColor = next ? '#111827' : ''
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light')
    } catch {
      // localStorage bi chan (che do an danh): van doi giao dien phien nay.
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-gray-900/90 backdrop-blur border-b border-red-100 dark:border-red-900 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <span className="w-9 h-9 rounded-full bg-red-600 text-white flex items-center justify-center text-lg font-bold">
            日
          </span>
          <span className="font-bold text-gray-900 dark:text-gray-50 leading-tight">
            Japanese N5
            <span className="hidden sm:block text-xs font-normal text-gray-500 dark:text-gray-400">Học tiếng Nhật cơ bản</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          <NavLink to="/" end className={linkClass}>
            Trang chủ
          </NavLink>
          <NavLink to="/alphabets" className={linkClass}>
            Bảng chữ cái
          </NavLink>
          <NavLink to="/vocabulary" className={linkClass}>
            Từ vựng
          </NavLink>
          <NavLink to="/grammar" className={linkClass}>
            Ngữ pháp
          </NavLink>
          <NavLink to="/kanji" className={linkClass}>
            Kanji
          </NavLink>
          <NavLink to="/lessons" className={linkClass}>
            Bài học
          </NavLink>
          <NavLink to="/exams" className={linkClass}>
            Thi thử
          </NavLink>
          <NavLink to="/listening" className={linkClass}>
            Luyện nghe
          </NavLink>
          <NavLink to="/advanced" className={linkClass}>
            Nâng cao
          </NavLink>
          {user && (
            <>
              <NavLink to="/progress" className={linkClass}>
                Tiến độ
              </NavLink>
              <NavLink to="/favorites" className={linkClass}>
                Từ yêu thích
              </NavLink>
            </>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={linkClass}>
              Quản trị
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle dark={dark} onToggle={toggleTheme} className="hidden md:inline-flex" />
          {user ? (
            <>
              <Link
                to="/profile"
                className="hidden sm:inline text-sm text-gray-700 dark:text-gray-200 hover:text-red-700 dark:hover:text-red-300"
                title="Xem hồ sơ của tôi"
              >
                {user.full_name || user.username}
                <span className="ml-1 text-xs px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300">
                  {user.role}
                </span>
              </Link>
              <button
                onClick={handleLogout}
                className="px-3 py-2 rounded-lg text-sm font-medium border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3 py-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                className="px-3 py-2 rounded-lg text-sm font-medium bg-red-600 text-white hover:bg-red-700"
              >
                Đăng ký
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Menu mobile: hien duoi header */}
      <nav className="md:hidden flex items-center gap-1 px-4 pb-2 overflow-x-auto">
        <ThemeToggle dark={dark} onToggle={toggleTheme} className="shrink-0" />
        <NavLink to="/" end className={linkClass}>
          Trang chủ
        </NavLink>
        <NavLink to="/alphabets" className={linkClass}>
          Bảng chữ cái
        </NavLink>
        <NavLink to="/vocabulary" className={linkClass}>
          Từ vựng
        </NavLink>
        <NavLink to="/grammar" className={linkClass}>
          Ngữ pháp
        </NavLink>
        <NavLink to="/kanji" className={linkClass}>
          Kanji
        </NavLink>
        <NavLink to="/lessons" className={linkClass}>
          Bài học
        </NavLink>
        <NavLink to="/exams" className={linkClass}>
          Thi thử
        </NavLink>
        <NavLink to="/listening" className={linkClass}>
          Luyện nghe
        </NavLink>
        <NavLink to="/advanced" className={linkClass}>
          Nâng cao
        </NavLink>
        {user && (
          <>
            <NavLink to="/profile" className={linkClass}>
              Hồ sơ
            </NavLink>
            <NavLink to="/progress" className={linkClass}>
              Tiến độ
            </NavLink>
            <NavLink to="/favorites" className={linkClass}>
              Từ yêu thích
            </NavLink>
          </>
        )}
        {isAdmin && (
          <NavLink to="/admin" className={linkClass}>
            Quản trị
          </NavLink>
        )}
      </nav>
    </header>
  )
}
