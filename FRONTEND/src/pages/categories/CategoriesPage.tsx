import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Tag, X } from 'lucide-react'
import { api } from '../../services/api'
import { useBusinessStore } from '../../stores/business'
import type { Category, PaginatedResponse, TransactionType } from '../../types/api'

const colors = ['#178252', '#108ca8', '#e88c0a', '#ef476f', '#6f5bdd']

export function CategoriesPage() {
  const businessId = useBusinessStore((state) => state.activeBusinessId)
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<TransactionType>('EXPENSE')
  const [modal, setModal] = useState(false)
  const [name, setName] = useState('')
  const [colorHex, setColorHex] = useState(colors[0])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const categories = useQuery({
    queryKey: ['categories', businessId, tab],
    queryFn: async () => (await api.get<PaginatedResponse<Category>>('/categories', { params: { businessId, page: 1, limit: 100, transactionType: tab } })).data.data.items,
    enabled: Boolean(businessId),
  })
  const createCategory = useMutation({
    mutationFn: async () => {
      if (!businessId) throw new Error('Usaha aktif belum dipilih')
      return api.post('/categories', { name: name.trim(), transactionType: tab, icon: 'tag', colorHex }, { params: { businessId } })
    },
    onSuccess: async () => {
      setModal(false)
      setName('')
      setError('')
      setSuccess('Kategori berhasil ditambahkan.')
      await queryClient.invalidateQueries({ queryKey: ['categories', businessId] })
    },
    onError: () => setError('Kategori gagal disimpan. Periksa nama dan koneksi server.'),
  })

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim()) {
      setError('Nama kategori wajib diisi.')
      return
    }
    setError('')
    createCategory.mutate()
  }

  return (
    <section>
      <div className="mb-6 flex items-end justify-between"><div><p className="text-[11px] font-bold tracking-[.18em] text-emerald-700">PENGELOLAAN KEUANGAN</p><h1 className="mt-1 text-3xl font-bold">Kategori</h1><p className="mt-1 text-sm text-slate-500">Kategori hanya berlaku untuk usaha yang sedang dipilih.</p></div><button onClick={() => { setError(''); setModal(true) }} className="flex h-10 items-center gap-2 rounded-lg bg-emerald-700 px-3 text-sm font-bold text-white"><Plus size={16} /> Tambah Kategori</button></div>
      {success && <p className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</p>}
      {categories.isError && <p role="alert" className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">Kategori tidak dapat dimuat. <button onClick={() => void categories.refetch()} className="font-bold underline">Coba lagi</button></p>}
      <div className="mb-4 flex gap-1 rounded-lg bg-slate-100 p-1"><button onClick={() => setTab('INCOME')} className={`h-9 rounded-md px-4 text-sm font-bold ${tab === 'INCOME' ? 'bg-white shadow-sm' : ''}`}>Pemasukan</button><button onClick={() => setTab('EXPENSE')} className={`h-9 rounded-md px-4 text-sm font-bold ${tab === 'EXPENSE' ? 'bg-white shadow-sm' : ''}`}>Pengeluaran</button></div>
      {categories.isLoading ? <div className="rounded-xl border bg-white p-8 text-center text-sm text-slate-500">Memuat kategori...</div> : categories.isError ? null : categories.data?.length ? <article className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{categories.data.map((category) => <div key={category.id} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4"><div className="grid size-11 place-items-center rounded-lg" style={{ background: `${category.colorHex}18`, color: category.colorHex }}><Tag size={20} /></div><div className="flex-1"><div className="font-bold">{category.name}</div><div className="mt-1 text-xs text-slate-500">{category.transactionType === 'INCOME' ? 'Kategori pemasukan' : 'Kategori pengeluaran'}</div></div></div>)}</article> : <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center"><div className="mx-auto grid size-12 place-items-center rounded-full bg-slate-100 text-slate-500"><Tag size={20} /></div><h2 className="mt-3 font-bold">Belum ada kategori {tab === 'INCOME' ? 'pemasukan' : 'pengeluaran'}</h2><p className="mt-1 text-sm text-slate-500">Tambahkan kategori untuk mulai mengelompokkan transaksi usaha ini.</p><button onClick={() => setModal(true)} className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white">Tambah kategori</button></div>}
      {modal && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/30 p-4"><form onSubmit={submit} className="w-full max-w-[440px] rounded-xl bg-white p-6 shadow-xl"><div className="mb-5 flex items-center justify-between"><h2 className="text-xl font-bold">Tambah Kategori</h2><button type="button" onClick={() => setModal(false)} aria-label="Tutup"><X size={18} /></button></div>{categories.isError && <p role="alert" className="mb-4 text-xs text-rose-700">Daftar kategori gagal dimuat, tetapi kategori baru masih dapat disimpan.</p>}<label htmlFor="category-name" className="mb-1 block text-sm font-semibold">Nama kategori</label><input id="category-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} className="mb-4 h-12 w-full rounded-lg border border-slate-300 px-3" placeholder="Contoh: Transportasi" /><label className="mb-1 block text-sm font-semibold">Jenis transaksi</label><div className="mb-4 grid grid-cols-2 gap-2"><button type="button" onClick={() => setTab('INCOME')} className={`h-10 rounded-lg border text-sm font-semibold ${tab === 'INCOME' ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : ''}`}>Pemasukan</button><button type="button" onClick={() => setTab('EXPENSE')} className={`h-10 rounded-lg border text-sm font-semibold ${tab === 'EXPENSE' ? 'border-rose-500 bg-rose-50 text-rose-700' : ''}`}>Pengeluaran</button></div><label className="mb-2 block text-sm font-semibold">Warna kategori</label><div className="mb-6 flex gap-2">{colors.map((color) => <button type="button" key={color} aria-label={`Pilih warna ${color}`} onClick={() => setColorHex(color)} className={`size-9 rounded-full border-4 ${colorHex === color ? 'border-slate-300' : 'border-white'} shadow`} style={{ background: color }} />)}</div>{error && <p role="alert" className="mb-4 text-sm text-rose-600">{error}</p>}<div className="flex gap-3"><button type="button" onClick={() => setModal(false)} className="h-11 flex-1 rounded-lg border font-bold">Batal</button><button disabled={createCategory.isPending} className="h-11 flex-1 rounded-lg bg-emerald-700 font-bold text-white disabled:opacity-50">{createCategory.isPending ? 'Menyimpan...' : 'Simpan'}</button></div></form></div>}
    </section>
  )
}
