import { useQuery } from '@tanstack/react-query'
import { ArrowDownLeft, ArrowUpRight, PieChart, Wallet } from 'lucide-react'
import { BarChart, Bar, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis, PieChart as RePieChart, Pie, Cell } from 'recharts'
import { Link } from 'react-router-dom'
import { api } from '../../services/api'
import { formatCurrencyIDR, formatDateID } from '../../utils/format'
import { getMonthLabel, getMonthRange } from '../../utils/period'
import { useBusinessStore } from '../../stores/business'
import type { ApiResponse, Budget, Business, CashFlowPoint, CategoryExpense, FinancialSummary, PaginatedResponse, Transaction, User } from '../../types/api'

export function DashboardPage() {
  const businessId = useBusinessStore((state) => state.activeBusinessId)
  const activeMonth = useBusinessStore((state) => state.activeMonth)
  const range = getMonthRange(activeMonth)
  const summary = useQuery({
    queryKey: ['reports', 'summary', businessId, range],
    queryFn: async () => (await api.get<ApiResponse<FinancialSummary>>('/reports/summary', { params: { businessId, ...range } })).data.data,
    enabled: Boolean(businessId),
  })
  const cashFlow = useQuery({
    queryKey: ['reports', 'cash-flow', businessId, range],
    queryFn: async () => (await api.get<ApiResponse<CashFlowPoint[]>>('/reports/cash-flow', { params: { businessId, ...range } })).data.data,
    enabled: Boolean(businessId),
  })
  const categories = useQuery({
    queryKey: ['reports', 'category-expenses', businessId, range],
    queryFn: async () => (await api.get<ApiResponse<CategoryExpense[]>>('/reports/category-expenses', { params: { businessId, ...range } })).data.data,
    enabled: Boolean(businessId),
  })
  const transactions = useQuery({
    queryKey: ['transactions', businessId, 'recent', range],
    queryFn: async () => (await api.get<PaginatedResponse<Transaction>>('/transactions', { params: { businessId, page: 1, limit: 5, ...range } })).data.data.items,
    enabled: Boolean(businessId),
  })
  const budgets = useQuery({
    queryKey: ['budgets', businessId],
    queryFn: async () => (await api.get<PaginatedResponse<Budget>>('/budgets', { params: { businessId, page: 1, limit: 100 } })).data.data.items,
    enabled: Boolean(businessId),
  })
  const businessList = useQuery({
    queryKey: ['businesses'],
    queryFn: async () => (await api.get<ApiResponse<Business[]>>('/businesses')).data.data,
    enabled: Boolean(businessId),
  })
  const user = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => (await api.get<ApiResponse<User>>('/auth/me')).data.data,
  })

  const failed = [summary, cashFlow, categories, transactions, budgets].some((query) => query.isError)
  const monthBudgets = (budgets.data ?? []).filter((item) => item.periodStart <= range.endDate && item.periodEnd >= range.startDate)
  const expensesTotal = (categories.data ?? []).reduce((total, item) => total + Number(item.amount), 0)
  const hasCashFlow = (cashFlow.data ?? []).some((item) => Number(item.income) > 0 || Number(item.expense) > 0)
  const currentBusiness = businessList.data?.find((item) => item.id === businessId)
  const monthLabel = getMonthLabel(activeMonth)
  const metrics = [
    { label: 'Pemasukan', amount: summary.data?.income, icon: ArrowDownLeft, tint: 'bg-primary-50 text-primary-600' },
    { label: 'Pengeluaran', amount: summary.data?.expense, icon: ArrowUpRight, tint: 'bg-rose-50 text-rose-600' },
    { label: 'Saldo Bersih', amount: summary.data?.balance, icon: Wallet, tint: 'bg-secondary-50 text-secondary-600' },
    { label: 'Sisa Anggaran', amount: summary.data?.budgetRemaining, icon: PieChart, tint: 'bg-accent-50 text-accent-600' },
  ]

  return (
    <section>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <p className="mb-1 text-[11px] font-bold tracking-[.18em] text-emerald-700">IKHTISAR KEUANGAN</p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950">Selamat datang{user.data?.name ? `, ${user.data.name}` : ''}</h1>
          <p className="mt-1 text-sm text-slate-500">{currentBusiness?.name ?? 'Usaha aktif'}</p>
        </div>
      </div>
      {failed && <div role="alert" className="mb-4 flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><span>Data belum dapat dimuat dari server. Nilai ditampilkan sebagai tidak tersedia, bukan nol.</span><button onClick={() => void Promise.all([summary.refetch(), cashFlow.refetch(), categories.refetch(), transactions.refetch(), budgets.refetch()])} className="font-bold underline">Coba lagi</button></div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, amount, icon: Icon, tint }) => (
          <article key={label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,.03)]">
            <div className="mb-4 flex items-center justify-between"><span className="text-sm font-medium text-slate-600">{label}</span><span className={`grid size-8 place-items-center rounded-lg ${tint}`}><Icon size={16} /></span></div>
            <div className="text-2xl font-bold tracking-tight">{amount === undefined ? (failed || summary.isLoading ? '—' : formatCurrencyIDR(0)) : formatCurrencyIDR(amount)}</div>
            <p className="mt-2 text-xs text-slate-500">Periode {monthLabel}</p>
          </article>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(300px,.8fr)]">
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold">Arus Kas</h2><p className="mt-1 text-xs text-slate-500">{formatDateID(range.startDate)} – {formatDateID(range.endDate)}</p>
          {cashFlow.isError ? <div role="alert" className="grid h-[250px] place-items-center text-center text-sm text-rose-700">Arus kas tidak dapat dimuat.</div> : hasCashFlow ? <div className="mt-4 h-[270px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={cashFlow.data} barGap={6}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="date" tickFormatter={(value: string) => formatDateID(value).replace(/\s+\d{4}$/, '')} tick={{ fontSize: 11 }} /><YAxis tickFormatter={(value) => `${Number(value) / 1000000} jt`} tick={{ fontSize: 11 }} /><Tooltip labelFormatter={(value) => formatDateID(String(value))} formatter={(value) => formatCurrencyIDR(Number(value))} /><Legend /><Bar name="Pemasukan" dataKey="income" fill="#178252" radius={[4, 4, 0, 0]} /><Bar name="Pengeluaran" dataKey="expense" fill="#fda4af" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div> : <div className="grid h-[250px] place-items-center text-center"><div><p className="font-semibold text-slate-700">Belum ada transaksi pada periode ini</p><p className="mt-1 text-sm text-slate-500">Arus kas akan muncul setelah pencatatan transaksi.</p></div></div>}
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold">Pengeluaran per Kategori</h2><p className="mt-1 text-xs text-slate-500">Periode {monthLabel}</p>
          {categories.isError ? <div role="alert" className="grid h-[180px] place-items-center text-center text-sm text-rose-700">Data kategori tidak dapat dimuat.</div> : categories.data?.length ? <div className="mt-2 grid grid-cols-[145px_1fr] items-center gap-2"><div className="h-[180px]"><ResponsiveContainer><RePieChart><Pie data={categories.data.map((item) => ({ ...item, value: Number(item.amount) }))} dataKey="value" innerRadius={48} outerRadius={70} paddingAngle={2}>{categories.data.map((item) => <Cell key={item.name} fill={item.colorHex} />)}</Pie><Tooltip formatter={(value) => formatCurrencyIDR(Number(value))} /></RePieChart></ResponsiveContainer></div><div className="space-y-3">{categories.data.map((item) => <div key={item.name} className="flex items-start gap-2 text-xs"><span className="mt-1 size-2 shrink-0 rounded-full" style={{ background: item.colorHex }} /><div><div className="font-medium">{item.name}</div><div className="mt-1 text-slate-500">{formatCurrencyIDR(item.amount)}</div></div></div>)}</div></div> : <div className="grid h-[180px] place-items-center text-center text-sm text-slate-500"><p>Belum ada pengeluaran<br />untuk ditampilkan.</p></div>}
          {expensesTotal > 0 && <p className="mt-2 border-t pt-3 text-xs text-slate-500">Total pengeluaran: {formatCurrencyIDR(expensesTotal)}</p>}
        </article>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(300px,.8fr)]">
        <article className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between p-5"><div><h2 className="font-bold">Transaksi Terbaru</h2><p className="mt-1 text-xs text-slate-500">{transactions.data?.length ?? (transactions.isError || transactions.isLoading ? '—' : 0)} catatan terbaru</p></div><Link to="/transactions" className="rounded-lg border px-3 py-2 text-xs font-bold">Semua transaksi →</Link></div>
          {transactions.isError ? <div role="alert" className="p-8 text-center text-sm text-rose-700">Transaksi tidak dapat dimuat.</div> : transactions.data?.length ? <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-y border-slate-100 bg-slate-50/70 text-xs text-slate-500"><tr><th className="px-5 py-3">Tanggal</th><th>Keterangan</th><th>Kategori</th><th>Jenis</th><th className="px-5 text-right">Nominal</th></tr></thead><tbody>{transactions.data.map((item) => <tr key={item.id} className="border-b border-slate-100 last:border-0"><td className="px-5 py-4 text-xs text-slate-600">{formatDateID(item.transactionDate)}</td><td><div className="font-semibold">{item.description}</div></td><td className="text-slate-600">{item.category.name}</td><td><span className={`rounded-md px-2 py-1 text-xs font-bold ${item.transactionType === 'INCOME' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{item.transactionType === 'INCOME' ? 'Pemasukan' : 'Pengeluaran'}</span></td><td className={`px-5 text-right font-bold ${item.transactionType === 'INCOME' ? 'text-emerald-700' : 'text-rose-700'}`}>{item.transactionType === 'INCOME' ? '+' : '−'} {formatCurrencyIDR(item.amount)}</td></tr>)}</tbody></table></div> : <div className="p-8 text-center text-sm text-slate-500">Belum ada transaksi untuk usaha ini. <Link className="font-bold text-emerald-700" to="/transactions/new">Tambah transaksi</Link></div>}
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold">Anggaran Bulan Ini</h2><p className="mt-1 text-xs text-slate-500">{budgets.isError || budgets.isLoading ? '—' : `${formatCurrencyIDR(monthBudgets.reduce((sum, item) => sum + Number(item.usedAmount), 0))} dari ${formatCurrencyIDR(monthBudgets.reduce((sum, item) => sum + Number(item.amount), 0))}`}</p>
          {budgets.isLoading ? <div className="grid h-36 place-items-center text-center text-sm text-slate-500">Memuat anggaran...</div> : budgets.isError ? <div role="alert" className="grid h-36 place-items-center text-center text-sm text-rose-700">Anggaran tidak dapat dimuat.</div> : monthBudgets.length ? monthBudgets.map((item) => { const used = Number(item.usedAmount); const limit = Number(item.amount); const percentage = limit > 0 ? Math.round(used / limit * 100) : 0; return <div key={item.id} className="mt-5"><div className="mb-2 flex justify-between text-sm"><span className="font-semibold">{item.category.name}</span><span className={`font-bold ${percentage > 100 ? 'text-rose-600' : percentage >= Number(item.alertThresholdPercent) ? 'text-amber-600' : 'text-slate-700'}`}>{percentage}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${percentage > 100 ? 'bg-rose-500' : percentage >= Number(item.alertThresholdPercent) ? 'bg-amber-500' : 'bg-emerald-600'}`} style={{ width: `${Math.min(percentage, 100)}%` }} /></div><p className="mt-2 text-xs text-slate-500">{formatCurrencyIDR(used)} / {formatCurrencyIDR(limit)}</p></div> }) : <div className="grid h-36 place-items-center text-center text-sm text-slate-500">Belum ada anggaran untuk periode ini.</div>}
        </article>
      </div>
    </section>
  )
}
