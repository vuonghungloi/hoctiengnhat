import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { apiErrorMessage, authApi, progressApi, userApi } from '../services/api'
import { inputClass, labelClass, primaryBtn } from '../components/Modal'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Backend tra loi tieng Viet khong dau — doi sang co dau cho de doc. */
function friendlyError(err, fallback) {
  const raw = apiErrorMessage(err, fallback)
  if (/Mat khau cu khong dung/i.test(raw)) return 'Mật khẩu cũ không đúng, vui lòng kiểm tra lại.'
  if (/Mat khau moi phai co it nhat 8 ky tu/i.test(raw)) return 'Mật khẩu mới phải có ít nhất 8 ký tự.'
  if (/email da ton tai/i.test(raw)) return 'Email này đã được dùng cho tài khoản khác.'
  if (/email khong hop le/i.test(raw)) return 'Email không hợp lệ.'
  return raw
}

export default function ProfilePage() {
  const { user, updateUser } = useAuth()
  const [me, setMe] = useState(user)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  // Form cap nhat ho so
  const [fullName, setFullName] = useState(user?.full_name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [profileError, setProfileError] = useState('')
  const [profileOk, setProfileOk] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  // Form doi mat khau
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordOk, setPasswordOk] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)

  // Tom tat tien do hoc (best-effort: loi thi chi an phan nay)
  const [stats, setStats] = useState(null)

  useEffect(() => {
    authApi
      .me()
      .then((res) => {
        setMe(res.data.data)
        setFullName(res.data.data.full_name || '')
        setEmail(res.data.data.email || '')
        updateUser(res.data.data)
      })
      .catch((err) => setLoadError(apiErrorMessage(err, 'Không tải được thông tin tài khoản.')))
      .finally(() => setLoading(false))
    progressApi
      .overview()
      .then((res) => setStats(res.data.data))
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setProfileError('')
    setProfileOk('')
    const trimmedEmail = email.trim()
    if (!EMAIL_RE.test(trimmedEmail)) {
      setProfileError('Email không hợp lệ.')
      return
    }
    setSavingProfile(true)
    try {
      const res = await userApi.updateProfile({
        full_name: fullName.trim(),
        email: trimmedEmail,
      })
      setMe(res.data.data)
      updateUser(res.data.data)
      setProfileOk('Đã lưu thông tin hồ sơ.')
    } catch (err) {
      setProfileError(friendlyError(err, 'Không lưu được hồ sơ, vui lòng thử lại.'))
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setPasswordError('')
    setPasswordOk('')
    if (!oldPassword) {
      setPasswordError('Vui lòng nhập mật khẩu hiện tại.')
      return
    }
    if (newPassword.length < 8) {
      setPasswordError('Mật khẩu mới phải có ít nhất 8 ký tự.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Mật khẩu mới nhập lại không khớp.')
      return
    }
    setChangingPassword(true)
    try {
      await userApi.changePassword({ old_password: oldPassword, new_password: newPassword })
      setPasswordOk('Đổi mật khẩu thành công. Lần đăng nhập sau hãy dùng mật khẩu mới.')
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setPasswordError(friendlyError(err, 'Không đổi được mật khẩu, vui lòng thử lại.'))
    } finally {
      setChangingPassword(false)
    }
  }

  if (loading) return <p className="py-16 text-center text-gray-500 dark:text-gray-400">Đang tải hồ sơ…</p>
  if (loadError || !me) {
    return (
      <div className="text-center py-16">
        <p className="text-red-700 dark:text-red-300">{loadError || 'Không tải được thông tin tài khoản.'}</p>
        <Link to="/" className="text-red-600 dark:text-red-400 font-medium inline-block mt-3">
          ← Về trang chủ
        </Link>
      </div>
    )
  }

  const lessons = stats?.lessons || {}
  const words = stats?.words || {}
  const exams = stats?.exams || {}

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-50">Hồ sơ của tôi</h1>
      <p className="text-gray-600 dark:text-gray-300 mt-1">Xem và cập nhật thông tin tài khoản, đổi mật khẩu.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-6">
          {/* Thong tin hien tai + sua ho so */}
          <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5 md:p-6">
            <div className="flex items-center gap-4">
              <span className="w-14 h-14 rounded-full bg-red-600 text-white flex items-center justify-center text-2xl font-bold shrink-0">
                {(me.full_name || me.username || '?').trim().charAt(0).toUpperCase()}
              </span>
              <div>
                <p className="text-xl font-bold text-gray-900 dark:text-gray-50">{me.full_name || me.username}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">@{me.username}</p>
                <span className="inline-block mt-1 text-xs px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300">
                  {me.role === 'ADMIN' ? 'Quản trị viên' : 'Học viên'}
                </span>
              </div>
            </div>

            <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="bg-gray-50 dark:bg-gray-800 rounded-xl px-3 py-2">
                <dt className="text-gray-500 dark:text-gray-400">Tên đăng nhập</dt>
                <dd className="font-medium text-gray-900 dark:text-gray-50">{me.username}</dd>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 rounded-xl px-3 py-2">
                <dt className="text-gray-500 dark:text-gray-400">Trạng thái</dt>
                <dd className="font-medium text-gray-900 dark:text-gray-50">{me.status === 'active' ? 'Đang hoạt động' : me.status}</dd>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 rounded-xl px-3 py-2">
                <dt className="text-gray-500 dark:text-gray-400">Tham gia từ</dt>
                <dd className="font-medium text-gray-900 dark:text-gray-50">
                  {me.created_at ? new Date(me.created_at).toLocaleDateString('vi-VN') : '—'}
                </dd>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 rounded-xl px-3 py-2">
                <dt className="text-gray-500 dark:text-gray-400">Email hiện tại</dt>
                <dd className="font-medium text-gray-900 dark:text-gray-50 break-all">{me.email}</dd>
              </div>
            </dl>

            <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
              <h2 className="font-bold text-gray-900 dark:text-gray-50">Cập nhật thông tin</h2>
              <div>
                <label className={labelClass} htmlFor="full_name">
                  Họ tên
                </label>
                <input
                  id="full_name"
                  className={inputClass}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Văn A"
                  autoComplete="name"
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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Tên đăng nhập không đổi được. Email phải chưa được dùng cho tài khoản khác.</p>
              {profileError && (
                <p className="text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{profileError}</p>
              )}
              {profileOk && (
                <p className="text-sm text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg px-3 py-2">{profileOk}</p>
              )}
              <button type="submit" disabled={savingProfile} className={`${primaryBtn} py-2.5 px-5`}>
                {savingProfile ? 'Đang lưu…' : 'Lưu thay đổi'}
              </button>
            </form>
          </section>

          {/* Doi mat khau */}
          <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5 md:p-6">
            <h2 className="font-bold text-gray-900 dark:text-gray-50 text-lg">Đổi mật khẩu</h2>
            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
              Mật khẩu mới phải có ít nhất 8 ký tự. Sau khi đổi, lần đăng nhập sau hãy dùng mật khẩu mới.
            </p>
            <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
              <div>
                <label className={labelClass} htmlFor="old_password">
                  Mật khẩu hiện tại
                </label>
                <input
                  id="old_password"
                  type="password"
                  className={inputClass}
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="new_password">
                  Mật khẩu mới
                </label>
                <input
                  id="new_password"
                  type="password"
                  className={inputClass}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="confirm_password">
                  Nhập lại mật khẩu mới
                </label>
                <input
                  id="confirm_password"
                  type="password"
                  className={inputClass}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                />
              </div>
              {passwordError && (
                <p className="text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{passwordError}</p>
              )}
              {passwordOk && (
                <p className="text-sm text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg px-3 py-2">{passwordOk}</p>
              )}
              <button type="submit" disabled={changingPassword} className={`${primaryBtn} py-2.5 px-5`}>
                {changingPassword ? 'Đang đổi…' : 'Đổi mật khẩu'}
              </button>
            </form>
          </section>
        </div>

        {/* Tom tat tien do hoc */}
        <aside className="lg:col-span-2">
          <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5 md:p-6 lg:sticky lg:top-24">
            <h2 className="font-bold text-gray-900 dark:text-gray-50 text-lg">Tóm tắt học tập</h2>
            {stats ? (
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between border-b border-gray-100 dark:border-gray-700 pb-2">
                  <dt className="text-gray-500 dark:text-gray-400">Bài học đã hoàn thành</dt>
                  <dd className="font-bold text-gray-900 dark:text-gray-50">
                    {lessons.completed || 0} / {lessons.total || 0}
                  </dd>
                </div>
                <div className="flex justify-between border-b border-gray-100 dark:border-gray-700 pb-2">
                  <dt className="text-gray-500 dark:text-gray-400">Từ vựng yêu thích</dt>
                  <dd className="font-bold text-gray-900 dark:text-gray-50">{words.favorited || 0}</dd>
                </div>
                <div className="flex justify-between border-b border-gray-100 dark:border-gray-700 pb-2">
                  <dt className="text-gray-500 dark:text-gray-400">Lượt thi thử đã nộp</dt>
                  <dd className="font-bold text-gray-900 dark:text-gray-50">{exams.attempts || 0}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500 dark:text-gray-400">Điểm thi thử cao nhất</dt>
                  <dd className="font-bold text-gray-900 dark:text-gray-50">
                    {exams.best_score != null ? `${exams.best_score} điểm` : '—'}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-3">Chưa tải được tóm tắt học tập.</p>
            )}
            <Link
              to="/progress"
              className="inline-block mt-4 text-sm text-red-600 dark:text-red-400 font-medium hover:underline"
            >
              Xem tiến độ chi tiết →
            </Link>
            <Link
              to="/favorites"
              className="inline-block mt-2 ml-4 text-sm text-red-600 dark:text-red-400 font-medium hover:underline"
            >
              Ôn từ yêu thích →
            </Link>
          </section>
        </aside>
      </div>
    </div>
  )
}
