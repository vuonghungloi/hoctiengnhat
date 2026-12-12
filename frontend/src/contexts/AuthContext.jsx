import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { apiErrorMessage, authApi } from '../services/api'

const AuthContext = createContext(null)

function loadUser() {
  try {
    return JSON.parse(localStorage.getItem('n5_user') || 'null')
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadUser)
  const [loading, setLoading] = useState(true)

  // Khi mo lai trang: neu co token thi kiem tra lai voi /auth/me.
  useEffect(() => {
    const token = localStorage.getItem('n5_token')
    if (!token) {
      setLoading(false)
      return
    }
    authApi
      .me()
      .then((res) => {
        setUser(res.data.data)
        localStorage.setItem('n5_user', JSON.stringify(res.data.data))
      })
      .catch(() => {
        localStorage.removeItem('n5_token')
        localStorage.removeItem('n5_user')
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  // Interceptor 401 xoa token o trang public thi xoa luon user trong
  // state (Navbar hien nut Dang nhap) ma khong chuyen trang.
  useEffect(() => {
    const onExpired = () => setUser(null)
    window.addEventListener('n5:auth-expired', onExpired)
    return () => window.removeEventListener('n5:auth-expired', onExpired)
  }, [])

  const saveSession = useCallback((data) => {
    // Backend tra {data: user, access_token}
    localStorage.setItem('n5_token', data.access_token)
    localStorage.setItem('n5_user', JSON.stringify(data.data))
    setUser(data.data)
  }, [])

  const login = useCallback(
    async (username, password) => {
      try {
        const res = await authApi.login({ username, password })
        saveSession(res.data)
        return { ok: true }
      } catch (err) {
        return { ok: false, message: apiErrorMessage(err, 'Sai tên đăng nhập hoặc mật khẩu.') }
      }
    },
    [saveSession],
  )

  const register = useCallback(
    async (payload) => {
      try {
        const res = await authApi.register(payload)
        saveSession(res.data)
        return { ok: true }
      } catch (err) {
        return { ok: false, message: apiErrorMessage(err, 'Đăng ký thất bại.') }
      }
    },
    [saveSession],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // JWT stateless: du server loi thi client van xoa token.
    }
    localStorage.removeItem('n5_token')
    localStorage.removeItem('n5_user')
    setUser(null)
  }, [])

  // Cap nhat thong tin user sau khi luu ho so thanh cong, de Navbar
  // hien ten moi ngay ma khong can dang nhap lai.
  const updateUser = useCallback((updated) => {
    setUser(updated)
    localStorage.setItem('n5_user', JSON.stringify(updated))
  }, [])

  const value = useMemo(
    () => ({ user, loading, isAdmin: user?.role === 'ADMIN', login, register, logout, updateUser }),
    [user, loading, login, register, logout, updateUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
