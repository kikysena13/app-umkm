import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { api } from '../../services/api'
import { useBusinessStore } from '../../stores/business'
import { formatCurrencyIDR, formatDateID } from '../../utils/format'
import { getMonthRange } from '../../utils/period'
import type { Category, PaginatedResponse, Budget } from '../../types/api'

function monthDates(month: string) {
  const [year, monthNumber] = month.split('-').map(Number)
  const lastDay = new Date(year, monthNumber, 0).getDate()
  return { periodStart: `${month}-01`, periodEnd: `${month}-${String(lastDay).padStart(2, '0')}` }
}

export function BudgetsPage() {
  const businessId = useBusinessStore((state) => state.activeBusinessId)
  const activeMonth = useBusinessStore((state) => state.activeMonth)
  const queryClient = useQueryClient()
  const [modal, setModal] = useState(false)
  const [categoryId, setCategoryId] = useState('')
  const [amount, setAmount] = useState('')
  const [period, setPeriod] = useState(activeMonth)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const budgets = useQuery({
    queryKey: ['budgets', businessId],
    queryFn: async () => (await api.get<PaginatedResponse<Budget>>('/budgets', { params: { businessId, page: 1, limit: 100 } })).data.data.items,
    enabled: Boolean(businessId),
  })
  const categories = useQuery({
    queryKey: ['categories', businessId, 'EXPENSE'],
    queryFn: async () => (await api.get<PaginatedResponse<Category>>('/categories', { params: { businessId, page: 1, limit: 100, transactionType: 'EXPENSE' } })).data.data.items,
    enabled: Boolean(businessId),
  })
  const createBudget = useMutation({
    mutationFn: async () => {
      if (!businessId) throw new Error('Usaha aktif belum dipilih')
      return api.post('/budgets', { categoryId, amount, ...monthDates(period) }, { params: { businessId } })
    },
    onSuccess: async () => {
      setModal(false)
      setAmount('')
      setCategoryId('')
      setError('')
      setSuccess('Anggaran berhasil disimpan.')
      await queryClient.invalidateQueries({ queryKey: ['budgets', businessId] })
      await queryClient.invalidateQueries({ queryKey: ['dashboard', businessId] })
      await queryClient.invalidateQueries({ queryKey: ['reports'] })
    },
    onError: () => setError('Anggaran gagal disimpan. Periksa periode, kategori, dan nominal.'),
  })

  const range = getMonthRange(activeMonth)
  const list = (budgets.data ?? []).filter((item) => item.periodStart <= range.endDate && item.periodEnd >= range.startDate)
  const allocated = list.reduce((sum, item) => sum + Number(item.amount), 0)
  const usedTotal = list.reduce((sum, item) => sum + Number(item.usedAmount), 0)

  function openBudgetModal() {
    setError('')
    setPeriod(activeMonth)
    setModal(true)
  }

  return (
    <section>
      <div className="mb-6 flex items-end justify-between"><div><p className="text-[11px] font-bold tracking-[.18em] text-emerald-700">RENCANA PENGELUARAN</p><h1 className="mt-1 text-3xl font-bold">Anggaran</h1><p className="mt-1 text-sm text-slate-500">Anggaran usaha aktif pada periode terpilih.</p></div><button onClick={openBudgetModal} className="flex h-10 items-center gap-2 rounded-lg bg-emerald-700 px-3 text-sm font-bold text-white"><Plus size={16} /> Atur Anggaran</button></div>
      {success && <p className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</p>}
      {budgets.isError && <p role="alert" className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">Anggaran tidak dapat dimuat. <button onClick={() => void budgets.refetch()} className="font-bold underline">Coba lagi</button></p>}
      <div className="mb-4 grid gap-4 sm:grid-cols-3"><article className="rounded-xl border bg-white p-4"><p className="text-xs text-slate-500">Total dialokasikan</p><p className="mt-1 text-xl font-bold">{budgets.isLoading || budgets.isError ? '—' : formatCurrencyIDR(allocated)}</p></article><article className="rounded-xl border bg-white p-4"><p className="text-xs text-slate-500">Total terpakai</p><p className="mt-1 text-xl font-bold">{budgets.isLoading || budgets.isError ? '—' : formatCurrencyIDR(usedTotal)}</p></article><article className="rounded-xl border bg-white p-4"><p className="text-xs text-slate-500">Sisa anggaran</p><p className="mt-1 text-xl font-bold">{budgets.isLoading || budgets.isError ? '—' : formatCurrencyIDR(allocated - usedTotal)}</p></article></div>
      {budgets.isLoading ? <div className="rounded-xl border bg-white p-8 text-center text-sm text-slate-500">Memuat anggaran...</div> : budgets.isError ? null : list.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map((budget) => { const used = Number(budget.usedAmount); const limit = Number(budget.amount); const percentage = limit > 0 ? Math.round(used / limit * 100) : 0; const threshold = Number(budget.alertThresholdPercent); const status = percentage > 100 ? 'Melebihi batas' : percentage >= threshold ? 'Hampir habis' : 'Aman'; return <article key={budget.id} className="rounded-xl border border-slate-200 bg-white p-5"><div className="mb-5"><h2 className="font-bold">{budget.category.name}</h2><p className="mt-1 text-xs text-slate-500">{formatDateID(budget.periodStart)} – {formatDateID(budget.periodEnd)}</p></div><div className="grid grid-cols-2 gap-3 text-sm"><div><p className="text-xs text-slate-500">Dialokasikan</p><p className="mt-1 font-bold">{formatCurrencyIDR(limit)}</p></div><div><p className="text-xs text-slate-500">Terpakai</p><p className="mt-1 font-bold">{formatCurrencyIDR(used)}</p></div></div><div className="mt-5"><div className="mb-2 flex justify-between text-xs"><span className="font-semibold">Penggunaan</span><span className={`font-bold ${percentage > 100 ? 'text-rose-600' : percentage >= threshold ? 'text-amber-600' : 'text-emerald-700'}`}>{percentage}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${percentage > 100 ? 'bg-rose-500' : percentage >= threshold ? 'bg-amber-500' : 'bg-emerald-600'}`} style={{ width: `${Math.min(percentage, 100)}%` }} /></div></div><div className="mt-4 flex justify-between border-t pt-4 text-xs"><span className="text-slate-500">Sisa</span><span className="font-bold">{formatCurrencyIDR(limit - used)}</span></div><div className={`mt-4 rounded-lg px-3 py-2 text-xs font-bold ${percentage > 100 ? 'bg-rose-50 text-rose-700' : percentage >= threshold ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>{status}</div></article>})}</div> : <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center"><h2 className="font-bold">Belum ada anggaran pada periode ini</h2><p className="mt-1 text-sm text-slate-500">Atur anggaran agar penggunaan dana usaha dapat dipantau.</p><button onClick={openBudgetModal} className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white">Atur anggaran</button></div>}
      {modal && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/30 p-4"><form onSubmit={(event) => { event.preventDefault(); if (!categoryId || Number(amount) <= 0) { setError('Pilih kategori dan masukkan anggaran lebih dari Rp 0.'); return } setError(''); createBudget.mutate() }} className="w-full max-w-[440px] rounded-xl bg-white p-6 shadow-xl"><div className="mb-5 flex items-center justify-between"><h2 className="text-xl font-bold">Atur Anggaran</h2><button type="button" onClick={() => setModal(false)} aria-label="Tutup"><X size={18} /></button></div><label htmlFor="budget-category" className="mb-1 block text-sm font-semibold">Kategori pengeluaran</label><select id="budget-category" required value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="mb-4 h-12 w-full rounded-lg border px-3"><option value="">Pilih kategori</option>{categories.data?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>{categories.isError && <p role="alert" className="mb-4 text-xs text-rose-700">Kategori gagal dimuat. <button type="button" onClick={() => void categories.refetch()} className="font-bold underline">Coba lagi</button></p>}{categories.isSuccess && !categories.data.length && <p className="mb-4 text-xs text-amber-700">Tambahkan kategori pengeluaran terlebih dahulu.</p>}<label htmlFor="budget-period" className="mb-1 block text-sm font-semibold">Periode</label><input id="budget-period" type="month" required value={period} onChange={(event) => setPeriod(event.target.value)} className="mb-4 h-12 w-full rounded-lg border px-3" /><label htmlFor="budget-amount" className="mb-1 block text-sm font-semibold">Nominal anggaran (Rp)</label><input id="budget-amount" required type="number" min="1" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} className="mb-5 h-12 w-full rounded-lg border px-3" placeholder="0" />{error && <p role="alert" className="mb-4 text-sm text-rose-600">{error}</p>}<div className="flex gap-3"><button type="button" onClick={() => setModal(false)} className="h-11 flex-1 rounded-lg border font-bold">Batal</button><button disabled={createBudget.isPending || categories.isLoading || categories.isError || !categories.data?.length} className="h-11 flex-1 rounded-lg bg-emerald-700 font-bold text-white disabled:opacity-50">{createBudget.isPending ? 'Menyimpan...' : 'Simpan'}</button></div></form></div>}
    </section>
  )
}
