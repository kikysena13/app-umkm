import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { Search, Plus, X, Trash2 } from 'lucide-react'
import { formatCurrencyIDR, formatDateID } from '../../utils/format'
import { getDefaultTransactionDate, getMonthRange } from '../../utils/period'
import { api } from '../../services/api'
import { useBusinessStore } from '../../stores/business'
import type { Category, PaginatedResponse, PaymentMethod, Transaction, TransactionType } from '../../types/api'

const transactionSchema = z.object({
  categoryId: z.string().min(1, 'Pilih kategori'),
  transactionType: z.enum(['INCOME', 'EXPENSE']),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Masukkan nominal Rupiah yang valid').refine((value) => Number(value) > 0, 'Nominal harus lebih dari Rp 0'),
  paymentMethod: z.enum(['CASH', 'BANK_TRANSFER', 'DEBIT_CARD', 'CREDIT_CARD', 'QRIS', 'EWALLET', 'OTHER']),
  description: z.string().trim().min(1, 'Keterangan wajib diisi').max(500),
  transactionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pilih tanggal yang valid'),
})

const methods: Array<{ value: PaymentMethod; label: string }> = [
  { value: 'CASH', label: 'Tunai' }, { value: 'BANK_TRANSFER', label: 'Transfer bank' },
  { value: 'DEBIT_CARD', label: 'Kartu debit' }, { value: 'CREDIT_CARD', label: 'Kartu kredit' },
  { value: 'QRIS', label: 'QRIS' }, { value: 'EWALLET', label: 'Dompet digital' }, { value: 'OTHER', label: 'Lainnya' },
]

export function TransactionsPage() {
  const businessId = useBusinessStore((state) => state.activeBusinessId)
  const activeMonth = useBusinessStore((state) => state.activeMonth)
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [modal, setModal] = useState(location.pathname.endsWith('/new'))
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null)
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [transactionDate, setTransactionDate] = useState(() => getDefaultTransactionDate(activeMonth))
  const [transactionType, setTransactionType] = useState<TransactionType>('INCOME')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH')
  const [categoryId, setCategoryId] = useState('')
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState<TransactionType | ''>('')
  const [filterCategory, setFilterCategory] = useState('')
  const [pagination, setPagination] = useState({ month: activeMonth, page: 1 })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const range = getMonthRange(activeMonth)
  const page = pagination.month === activeMonth ? pagination.page : 1

  function closeModal() {
    setModal(false)
    if (location.pathname.endsWith('/new')) navigate('/transactions', { replace: true })
  }

  function openModal() {
    setError('')
    setSuccess('')
    setTransactionDate(getDefaultTransactionDate(activeMonth))
    setModal(true)
    navigate('/transactions/new')
  }

  const categoriesQuery = useQuery({
    queryKey: ['categories', businessId],
    queryFn: async () => (await api.get<PaginatedResponse<Category>>('/categories', { params: { businessId, page: 1, limit: 100 } })).data.data.items,
    enabled: Boolean(businessId),
  })
  const transactionsQuery = useQuery({
    queryKey: ['transactions', businessId, activeMonth, page, search, filterType, filterCategory],
    queryFn: async () => (await api.get<PaginatedResponse<Transaction>>('/transactions', {
      params: { businessId, page, limit: 10, ...range, ...(search ? { search } : {}), ...(filterType ? { type: filterType } : {}), ...(filterCategory ? { categoryId: filterCategory } : {}) },
    })).data.data,
    enabled: Boolean(businessId),
  })
  const availableCategories = useMemo(() => (categoriesQuery.data ?? []).filter((category) => category.transactionType === transactionType && !category.isArchived), [categoriesQuery.data, transactionType])

  const saveTransaction = useMutation({
    mutationFn: async (body: z.infer<typeof transactionSchema>) => {
      if (!businessId) throw new Error('Pilih usaha aktif terlebih dahulu')
      return api.post('/transactions', body, { params: { businessId } })
    },
    onSuccess: async () => {
      closeModal()
      setAmount('')
      setDescription('')
      setTransactionDate(getDefaultTransactionDate(activeMonth))
      setError('')
      setSuccess('Transaksi berhasil disimpan.')
      await queryClient.invalidateQueries({ queryKey: ['transactions', businessId] })
      await queryClient.invalidateQueries({ queryKey: ['dashboard', businessId] })
      await queryClient.invalidateQueries({ queryKey: ['reports'] })
      await queryClient.invalidateQueries({ queryKey: ['budgets', businessId] })
    },
    onError: (cause) => setError(cause instanceof Error ? cause.message : 'Transaksi gagal disimpan. Coba lagi.'),
  })
  const deleteTransaction = useMutation({
    mutationFn: async (transaction: Transaction) => {
      if (!businessId) throw new Error('Pilih usaha aktif terlebih dahulu')
      return api.delete(`/transactions/${transaction.id}`, { params: { businessId } })
    },
    onSuccess: async () => {
      setDeleteTarget(null)
      setSuccess('Transaksi berhasil dihapus.')
      await queryClient.invalidateQueries({ queryKey: ['transactions', businessId] })
      await queryClient.invalidateQueries({ queryKey: ['dashboard', businessId] })
      await queryClient.invalidateQueries({ queryKey: ['reports'] })
      await queryClient.invalidateQueries({ queryKey: ['budgets', businessId] })
    },
    onError: (cause) => setError(cause instanceof Error ? cause.message : 'Transaksi gagal dihapus.'),
  })

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = transactionSchema.safeParse({ categoryId, transactionType, amount, paymentMethod, description, transactionDate })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Periksa kembali data transaksi.')
      return
    }
    if (!availableCategories.some((category) => category.id === parsed.data.categoryId)) {
      setError('Kategori belum tersedia. Tambahkan kategori yang sesuai terlebih dahulu.')
      return
    }
    setError('')
    saveTransaction.mutate(parsed.data)
  }

  const results = transactionsQuery.data
  const totalItems = results?.pagination.totalItems
  const totalPages = Math.max(1, results?.pagination.totalPages ?? 1)

  return (
    <section>
      <div className="mb-6">
        <p className="text-[11px] font-bold tracking-[.18em] text-emerald-700">PENCATATAN USAHA</p>
        <h1 className="mt-1 text-3xl font-bold">Transaksi</h1>
        <p className="mt-1 text-sm text-slate-500">Catat dan telusuri transaksi untuk usaha aktif.</p>
      </div>
      {error && !modal && <div role="alert" className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {success && <div className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</div>}
      {transactionsQuery.isError && <div role="alert" className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">Transaksi tidak dapat dimuat. <button onClick={() => void transactionsQuery.refetch()} className="font-bold underline">Coba lagi</button></div>}
      {categoriesQuery.isError && <div role="alert" className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">Daftar kategori tidak dapat dimuat. <button onClick={() => void categoriesQuery.refetch()} className="font-bold underline">Coba lagi</button></div>}
      <article className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between p-5"><h2 className="font-bold">Transaksi periode ini <span className="ml-1 text-xs font-medium text-slate-500">({totalItems ?? '—'})</span></h2><button onClick={openModal} className="flex h-10 items-center gap-2 rounded-lg bg-emerald-700 px-3 text-sm font-bold text-white"><Plus size={16} /> Tambah Transaksi</button></div>
        <div className="flex flex-wrap gap-2 px-5 pb-4">
          <label className="flex h-10 min-w-[220px] flex-1 items-center gap-2 rounded-lg border px-3"><Search size={16} className="text-slate-400" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPagination({ month: activeMonth, page: 1 }) }} className="w-full border-0 text-sm" placeholder="Cari deskripsi atau kategori..." /></label>
          <select value={filterType} onChange={(event) => { setFilterType(event.target.value as TransactionType | ''); setPagination({ month: activeMonth, page: 1 }) }} className="h-10 rounded-lg border px-3 text-sm"><option value="">Semua jenis</option><option value="INCOME">Pemasukan</option><option value="EXPENSE">Pengeluaran</option></select>
          <select value={filterCategory} onChange={(event) => { setFilterCategory(event.target.value); setPagination({ month: activeMonth, page: 1 }) }} className="h-10 rounded-lg border px-3 text-sm"><option value="">Semua kategori</option>{categoriesQuery.data?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm"><thead className="border-y bg-slate-50/70 text-xs text-slate-500"><tr><th className="px-5 py-3">Tanggal</th><th>Keterangan</th><th>Kategori</th><th>Pembayaran</th><th>Jenis</th><th className="px-5 text-right">Nominal</th><th /></tr></thead>
            <tbody>{transactionsQuery.isLoading ? <tr><td colSpan={7} className="p-8 text-center text-slate-500">Memuat transaksi...</td></tr> : transactionsQuery.isError ? <tr><td colSpan={7} className="p-8 text-center text-rose-700">Data transaksi tidak tersedia.</td></tr> : results?.items.length ? results.items.map((item) => <tr key={item.id} className="border-b last:border-0"><td className="px-5 py-4 text-xs text-slate-600">{formatDateID(item.transactionDate)}</td><td className="font-semibold">{item.description}</td><td className="text-slate-600">{item.category.name}</td><td className="text-slate-500">{methods.find((method) => method.value === item.paymentMethod)?.label ?? 'Lainnya'}</td><td><span className={`rounded-md px-2 py-1 text-xs font-bold ${item.transactionType === 'INCOME' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{item.transactionType === 'INCOME' ? 'Pemasukan' : 'Pengeluaran'}</span></td><td className={`px-5 text-right font-bold ${item.transactionType === 'INCOME' ? 'text-emerald-700' : 'text-rose-700'}`}>{item.transactionType === 'INCOME' ? '+' : '−'} {formatCurrencyIDR(item.amount)}</td><td className="pr-4"><button onClick={() => setDeleteTarget(item)} aria-label={`Hapus ${item.description}`} className="grid size-8 place-items-center rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600">•••</button></td></tr>) : <tr><td colSpan={7} className="p-10 text-center"><p className="font-semibold text-slate-700">Belum ada transaksi</p><p className="mt-1 text-sm text-slate-500">Transaksi usaha ini akan tampil di sini setelah dicatat.</p></td></tr>}</tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-5 py-4 text-xs text-slate-500"><span>Menampilkan {results?.items.length ?? '—'} dari {totalItems ?? '—'} transaksi</span><div className="flex gap-1"><button disabled={page <= 1} onClick={() => setPagination({ month: activeMonth, page: page - 1 })} className="size-8 rounded border disabled:opacity-40">‹</button><span className="grid min-w-8 place-items-center rounded bg-emerald-700 px-2 text-white">{page}</span><button disabled={page >= totalPages} onClick={() => setPagination({ month: activeMonth, page: page + 1 })} className="size-8 rounded border disabled:opacity-40">›</button></div></div>
      </article>
      {modal && <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/30"><button className="absolute inset-0" onClick={closeModal} aria-label="Tutup" /><form onSubmit={submit} className="relative h-full w-full max-w-[460px] overflow-y-auto bg-white p-6 shadow-xl">
        <div className="mb-6 flex items-center justify-between"><h2 className="text-xl font-bold">Tambah Transaksi</h2><button type="button" onClick={closeModal} className="grid size-9 place-items-center rounded-lg border"><X size={18} /></button></div>
        <label className="mb-2 block text-sm font-semibold">Jenis transaksi</label><div className="mb-5 grid grid-cols-2 gap-2"><button type="button" onClick={() => { setTransactionType('INCOME'); setCategoryId('') }} className={`h-11 rounded-lg border text-sm font-bold ${transactionType === 'INCOME' ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : ''}`}>Pemasukan</button><button type="button" onClick={() => { setTransactionType('EXPENSE'); setCategoryId('') }} className={`h-11 rounded-lg border text-sm font-bold ${transactionType === 'EXPENSE' ? 'border-rose-500 bg-rose-50 text-rose-700' : ''}`}>Pengeluaran</button></div>
        <label htmlFor="transaction-amount" className="mb-1 block text-sm font-semibold">Nominal (Rp)</label><input id="transaction-amount" value={amount} onChange={(event) => setAmount(event.target.value)} type="number" min="0.01" step="0.01" className="mb-4 h-12 w-full rounded-lg border border-slate-300 px-3 text-lg font-bold" placeholder="0" />
        <label htmlFor="transaction-category" className="mb-1 block text-sm font-semibold">Kategori</label><select id="transaction-category" required value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="mb-4 h-12 w-full rounded-lg border border-slate-300 px-3"><option value="">Pilih kategori</option>{availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
        {categoriesQuery.isLoading && <p className="mb-4 text-xs text-slate-500">Memuat kategori...</p>}
        {categoriesQuery.isError && <p role="alert" className="mb-4 text-xs text-rose-700">Kategori gagal dimuat. <button type="button" onClick={() => void categoriesQuery.refetch()} className="font-bold underline">Coba lagi</button></p>}
        {categoriesQuery.isSuccess && !availableCategories.length && <p className="mb-4 text-xs text-amber-700">Belum ada kategori {transactionType === 'INCOME' ? 'pemasukan' : 'pengeluaran'}. <Link to="/categories" className="font-bold underline">Buat kategori</Link> terlebih dahulu.</p>}
        <label htmlFor="transaction-date" className="mb-1 block text-sm font-semibold">Tanggal</label><input id="transaction-date" type="date" value={transactionDate} onChange={(event) => setTransactionDate(event.target.value)} className="mb-4 h-12 w-full rounded-lg border border-slate-300 px-3" />
        <label htmlFor="transaction-description" className="mb-1 block text-sm font-semibold">Keterangan</label><textarea id="transaction-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} className="mb-4 h-24 w-full rounded-lg border border-slate-300 p-3" placeholder="Contoh: Penjualan hari ini" />
        <label htmlFor="transaction-payment" className="mb-1 block text-sm font-semibold">Metode pembayaran</label><select id="transaction-payment" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)} className="mb-4 h-12 w-full rounded-lg border border-slate-300 px-3">{methods.map((method) => <option key={method.value} value={method.value}>{method.label}</option>)}</select>
        {error && <p role="alert" className="mb-4 text-sm text-rose-600">{error}</p>}
        <div className="flex gap-3"><button type="button" onClick={closeModal} className="h-11 flex-1 rounded-lg border font-bold">Batal</button><button disabled={saveTransaction.isPending || categoriesQuery.isLoading || categoriesQuery.isError || !availableCategories.length} className="h-11 flex-1 rounded-lg bg-emerald-700 font-bold text-white disabled:opacity-50">{saveTransaction.isPending ? 'Menyimpan...' : 'Simpan transaksi'}</button></div>
      </form></div>}
      {deleteTarget && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/30 p-4"><div className="w-full max-w-[420px] rounded-xl bg-white p-6 shadow-xl"><div className="mb-4 grid size-11 place-items-center rounded-full bg-rose-50 text-rose-600"><Trash2 /></div><h2 className="text-xl font-bold">Hapus transaksi?</h2><p className="mt-2 text-sm text-slate-500">“{deleteTarget.description}” akan dihapus dari pencatatan aktif.</p><div className="mt-6 flex gap-3"><button onClick={() => setDeleteTarget(null)} className="h-11 flex-1 rounded-lg border font-bold">Batal</button><button disabled={deleteTransaction.isPending} onClick={() => deleteTransaction.mutate(deleteTarget)} className="h-11 flex-1 rounded-lg bg-rose-600 font-bold text-white disabled:opacity-50">{deleteTransaction.isPending ? 'Menghapus...' : 'Ya, hapus'}</button></div></div></div>}
    </section>
  )
}
