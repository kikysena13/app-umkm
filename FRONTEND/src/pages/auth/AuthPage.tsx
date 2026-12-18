import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { BarChart3, Eye, EyeOff } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../../services/api'

type AuthLocationState = { from?: string }

export function AuthPage({ register = false }: { register?: boolean }) {
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const [visible, setVisible] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      await api.post(register ? '/auth/register' : '/auth/login', {
        name: register ? String(form.get('name')) : undefined,
        email: String(form.get('email')),
        password: String(form.get('password')),
      })
      await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
      await queryClient.invalidateQueries({ queryKey: ['businesses'] })
      const from = (location.state as AuthLocationState | null)?.from
      const destination = from?.startsWith('/') && !from.startsWith('//')
        ? from
        : register ? '/onboarding' : '/'
      navigate(destination, { replace: true })
    } catch (cause) {
      if (isAxiosError<{ message?: string }>(cause)) {
        setError(cause.response?.data.message ?? (cause.response
          ? 'Permintaan gagal. Periksa kembali data yang dimasukkan.'
          : 'Tidak dapat terhubung ke server. Periksa koneksi, lalu coba lagi.'))
      } else {
        setError('Terjadi kesalahan saat memproses akun. Coba lagi.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] grid bg-white lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-[linear-gradient(135deg,#126a46_0%,#108ca8_100%)] p-10 text-white lg:flex">
        <div className="flex items-center gap-3"><div className="grid size-10 place-items-center rounded-lg bg-emerald-400/20"><BarChart3 /></div><span className="text-xl font-bold">UMKM Finance</span></div>
        <div className="max-w-[520px]"><p className="mb-5 text-[11px] font-bold tracking-[.18em] text-emerald-200">KEUANGAN USAHA, LEBIH TERTATA</p><h1 className="text-5xl font-bold leading-tight">Kelola usaha dengan lebih percaya diri.</h1><p className="mt-5 max-w-md text-slate-200">Lihat arus kas, kendalikan anggaran, dan ambil keputusan keuangan dengan lebih rapi.</p></div>
        <p className="text-xs text-slate-300">UMKM FINANCE / RUANG KERJA USAHA</p>
      </aside>
      <main className="flex items-center justify-center overflow-y-auto bg-[radial-gradient(circle_at_top_left,#e5f5ec_0%,transparent_38%),radial-gradient(circle_at_bottom_right,#e5f6fb_0%,#f8fbf9_55%)] p-6">
        <form onSubmit={submit} className="w-full max-w-[440px] rounded-2xl border border-primary-100 bg-white p-7 shadow-xl shadow-primary-900/5 sm:p-9">
          <div className="mb-7 flex items-center gap-3 lg:hidden"><div className="grid size-10 place-items-center rounded-xl bg-primary-50 text-primary-700"><BarChart3 size={20} /></div><span className="font-bold">UMKM Finance</span></div>
          <h1 className="text-3xl font-bold">{register ? 'Buat akun baru' : 'Selamat datang kembali'}</h1>
          <p className="mb-8 mt-2 text-sm text-slate-500">{register ? 'Daftar untuk mulai mengelola keuangan usaha.' : 'Masuk untuk melanjutkan ke ruang kerja Anda.'}</p>
          {register && <><label htmlFor="auth-name" className="mb-1 block text-sm font-semibold">Nama lengkap</label><input id="auth-name" name="name" required minLength={2} maxLength={150} autoComplete="name" className="mb-4 h-12 w-full rounded-lg border px-3" /></>}
          <label htmlFor="auth-email" className="mb-1 block text-sm font-semibold">Email</label>
          <input id="auth-email" name="email" type="email" required autoComplete="email" className="mb-4 h-12 w-full rounded-lg border px-3" placeholder="nama@contoh.id" />
          <label htmlFor="auth-password" className="mb-1 block text-sm font-semibold">Kata sandi</label>
          <div className="relative">
            <input id="auth-password" name="password" type={visible ? 'text' : 'password'} required minLength={8} autoComplete={register ? 'new-password' : 'current-password'} className="mb-2 h-12 w-full rounded-lg border px-3 pr-12" placeholder="Masukkan kata sandi" />
            <button type="button" onClick={() => setVisible((value) => !value)} aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} className="absolute right-3 top-3 text-slate-400">{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          {error && <p role="alert" className="mb-4 text-sm text-rose-600">{error}</p>}
          <button disabled={loading} className="mt-4 h-12 w-full rounded-lg bg-emerald-700 font-bold text-white disabled:opacity-50">{loading ? 'Memproses...' : register ? 'Daftar' : 'Masuk'}</button>
          <p className="mt-6 text-center text-sm text-slate-500">{register ? 'Sudah punya akun?' : 'Belum punya akun?'} <Link to={register ? '/login' : '/register'} state={location.state} className="font-bold text-emerald-700">{register ? 'Masuk' : 'Daftar sekarang'}</Link></p>
        </form>
      </main>
    </div>
  )
}
