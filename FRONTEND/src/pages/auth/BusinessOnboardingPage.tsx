import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BarChart3 } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'
import { api } from '../../services/api'
import { useBusinessStore } from '../../stores/business'
import type { Business as BusinessDto } from '../../routes/guards'

type CreateBusiness = { name: string; businessType: string; description: string }

export function BusinessOnboardingPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const setActiveBusinessId = useBusinessStore((state) => state.setActiveBusinessId)
  const auth = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => (await api.get('/auth/me')).data,
  })
  const existingBusinesses = useQuery({
    queryKey: ['businesses'],
    queryFn: async () => (await api.get<{ data: BusinessDto[] }>('/businesses')).data.data,
    enabled: auth.isSuccess,
  })
  const [error, setError] = useState('')
  const createBusiness = useMutation({
    mutationFn: async (body: CreateBusiness) =>
      (await api.post<{ data: BusinessDto }>('/businesses', body)).data.data,
    onSuccess: async (business) => {
      setActiveBusinessId(business.id)
      await queryClient.invalidateQueries({ queryKey: ['businesses'] })
      navigate('/', { replace: true })
    },
    onError: () => setError('Usaha belum berhasil disimpan. Periksa koneksi dan coba lagi.'),
  })

  if (auth.isLoading || (auth.isSuccess && existingBusinesses.isLoading)) {
    return <main className="grid min-h-screen place-items-center"><p className="animate-pulse text-sm text-slate-500">Menyiapkan akun...</p></main>
  }
  if (auth.isError) return <Navigate to="/login" replace />
  if (existingBusinesses.data?.length) return <Navigate to="/" replace />

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError('')
    createBusiness.mutate({
      name: String(form.get('name')).trim(),
      businessType: String(form.get('businessType')),
      description: String(form.get('description')).trim(),
    })
  }

  return (
    <main className="grid min-h-screen bg-[#f5faf7] lg:grid-cols-[minmax(280px,.8fr)_1fr]">
      <aside className="hidden flex-col justify-between bg-[linear-gradient(135deg,#126a46_0%,#108ca8_100%)] p-10 text-white lg:flex">
        <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-lg bg-emerald-400/20"><BarChart3 /></span><span className="text-xl font-bold">UMKM Finance</span></div>
        <div><p className="text-[11px] font-bold tracking-[.18em] text-emerald-200">LANGKAH PERTAMA</p><h1 className="mt-4 text-4xl font-bold leading-tight">Kenali usaha Anda, mulai tertata.</h1><p className="mt-4 text-sm text-slate-200">Lengkapi profil usaha untuk membuka ruang kerja keuangan Anda.</p></div>
        <p className="text-xs text-slate-300">Data usaha hanya dapat diakses oleh anggotanya.</p>
      </aside>
      <section className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-[500px] rounded-2xl border border-primary-100 bg-white p-6 shadow-xl shadow-primary-900/5 sm:p-8">
          <p className="text-[11px] font-bold tracking-[.18em] text-emerald-700">PENGATURAN AWAL</p>
          <h2 className="mt-2 text-2xl font-bold">Daftarkan usaha Anda</h2>
          <p className="mb-6 mt-2 text-sm text-slate-500">Profil usaha diperlukan sebelum Anda dapat mencatat transaksi dan mengelola laporan.</p>
          <label htmlFor="business-name" className="mb-1 block text-sm font-semibold">Nama usaha</label>
          <input id="business-name" name="name" required minLength={2} maxLength={150} className="mb-4 h-12 w-full rounded-lg border border-slate-300 px-3" placeholder="Contoh: Kedai Kopi Nusantara" />
          <label htmlFor="business-type" className="mb-1 block text-sm font-semibold">Jenis usaha</label>
          <select id="business-type" name="businessType" required className="mb-4 h-12 w-full rounded-lg border border-slate-300 px-3">
            <option value="">Pilih jenis usaha</option><option>Kuliner</option><option>Retail</option><option>Jasa</option><option>Manufaktur</option><option>Lainnya</option>
          </select>
          <label htmlFor="business-description" className="mb-1 block text-sm font-semibold">Deskripsi <span className="font-normal text-slate-400">(opsional)</span></label>
          <textarea id="business-description" name="description" maxLength={2000} className="mb-5 min-h-24 w-full rounded-lg border border-slate-300 p-3" placeholder="Ceritakan produk atau layanan usaha Anda" />
          {error && <p role="alert" className="mb-4 text-sm text-rose-600">{error}</p>}
          <button disabled={createBusiness.isPending} className="h-12 w-full rounded-lg bg-emerald-700 font-bold text-white disabled:opacity-50">{createBusiness.isPending ? 'Menyimpan...' : 'Simpan dan lanjutkan'}</button>
          <p className="mt-4 text-center text-xs text-slate-500">Data usaha Anda akan dibuat setelah Anda menyimpan formulir ini.</p>
        </form>
      </section>
    </main>
  )
}
