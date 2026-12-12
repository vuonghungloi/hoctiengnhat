import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { inputClass, labelClass, primaryBtn } from '../components/Modal'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', email: '', password: '', full_name: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password.length < 8) {
      setError('Mật khẩu phải có ít nhất 8 ký tự.')
      return
    }
    setBusy(true)
    const res = await register({
      username: form.username.trim(),
      email: form.email.trim(),
      password: form.password,
      full_name: form.full_name.trim(),
    })
    setBusy(false)
    if (res.ok) navigate('/')
    else setError(res.message)
  }

  return (
    <div className="max-w-md mx-auto bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-6 md:p-8">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50">Đăng ký tài khoản</h1>
      <p className="text-gray-600 dark:text-gray-300 mt-1 text-sm">
        Đã có tài khoản?{' '}
        <Link to="/login" className="text-red-600 dark:text-red-400 font-medium">
          Đăng nhập
        </Link>
      </p>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className={labelClass} htmlFor="full_name">
            Họ tên
          </label>
          <input id="full_name" className={inputClass} value={form.full_name} onChange={set('full_name')} />
        </div>
        <div>
          <label className={labelClass} htmlFor="username">
            Tên đăng nhập
          </label>
          <input
            id="username"
            className={inputClass}
            value={form.username}
            onChange={set('username')}
            required
            minLength={3}
            autoComplete="username"
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            className={inputClass}
            value={form.email}
            onChange={set('email')}
            required
            autoComplete="email"
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="password">
            Mật khẩu (ít nhất 8 ký tự)
          </label>
          <input
            id="password"
            type="password"
            className={inputClass}
            value={form.password}
            onChange={set('password')}
            required
            minLength={8}
            autoComplete="new-password"
          />
        </div>
        {error && <p className="text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}
        <button type="submit" disabled={busy} className={`${primaryBtn} w-full py-2.5`}>
          {busy ? 'Đang đăng ký…' : 'Tạo tài khoản'}
        </button>
      </form>
    </div>
  )
}
