import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CalendarDays } from 'lucide-react'
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { api } from '../../services/api'
import { useBusinessStore } from '../../stores/business'
import { createCsv } from '../../utils/csv'
import { formatCurrencyIDR, formatDateID } from '../../utils/format'
import { getMonthLabel, getMonthRange } from '../../utils/period'
import type { ApiResponse, CashFlowPoint, CategoryExpense, FinancialSummary, PaginatedResponse, Transaction } from '../../types/api'

export function ReportsPage() {
  const businessId = useBusinessStore((state) => state.activeBusinessId)
  const month = useBusinessStore((state) => state.activeMonth)
  const setMonth = useBusinessStore((state) => state.setActiveMonth)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const range = getMonthRange(month)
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
  const categoryExpenses = useQuery({
    queryKey: ['reports', 'category-expenses', businessId, range],
    queryFn: async () => (await api.get<ApiResponse<CategoryExpense[]>>('/reports/category-expenses', { params: { businessId, ...range } })).data.data,
    enabled: Boolean(businessId),
  })
  const transactions = useQuery({
    queryKey: ['transactions', businessId, 'report', range],
    queryFn: async () => (await api.get<PaginatedResponse<Transaction>>('/transactions', { params: { businessId, page: 1, limit: 100, ...range } })).data.data.items,
    enabled: Boolean(businessId),
  })
  const hasData = (cashFlow.data ?? []).some((item) => Number(item.income) > 0 || Number(item.expense) > 0)
  const monthLabel = getMonthLabel(month)
  const failed = [summary, cashFlow, categoryExpenses, transactions].some((query) => query.isError)
  const loading = [summary, cashFlow, categoryExpenses, transactions].some((query) => query.isLoading)

  async function exportCsv() {
    if (!businessId || !summary.data || !categoryExpenses.data || !transactions.data) return

    setExporting(true)
    setExportError('')
    try {
      const firstPage = await api.get<PaginatedResponse<Transaction>>('/transactions', { params: { businessId, page: 1, limit: 100, ...range } })
      const { items, pagination } = firstPage.data.data
      const allTransactions = [...items]
      for (let page = 2; page <= pagination.totalPages; page += 1) {
        const result = await api.get<PaginatedResponse<Transaction>>('/transactions', { params: { businessId, page, limit: 100, ...range } })
        allTransactions.push(...result.data.data.items)
      }

      const rows = [
        ['Laporan UMKM Finance'],
        ['Periode', monthLabel],
        [],
        ['Ringkasan', 'Nominal'],
        ['Pemasukan', summary.data.income],
        ['Pengeluaran', summary.data.expense],
        ['Saldo bersih', summary.data.balance],
        [],
        ['Pengeluaran per kategori', 'Nominal'],
        ...categoryExpenses.data.map((item) => [item.name, item.amount]),
        [],
        ['Tanggal', 'Keterangan', 'Kategori', 'Jenis', 'Metode pembayaran', 'Nominal'],
        ...allTransactions.map((item) => [
          item.transactionDate,
          item.description,
          item.category.name,
          item.transactionType === 'INCOME' ? 'Pemasukan' : 'Pengeluaran',
          item.paymentMethod,
          item.amount,
        ]),
      ]
      const blob = new Blob([`\uFEFF${createCsv(rows)}`], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `laporan-${month}.csv`
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setExportError('Laporan gagal diekspor. Periksa koneksi, lalu coba lagi.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <section id="report-content">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-[11px] font-bold tracking-[.18em] text-emerald-700">ANALISIS KEUANGAN</p><h1 className="mt-1 text-3xl font-bold">Laporan</h1><p className="mt-1 text-sm text-slate-500">Ringkasan keuangan usaha aktif pada periode yang dipilih.</p></div>
        <div className="flex gap-2 print:hidden">
          <button type="button" onClick={() => window.print()} className="h-10 rounded-lg border px-3 text-sm font-semibold">Ekspor PDF</button>
          <button type="button" onClick={() => void exportCsv()} disabled={loading || failed || exporting || !businessId} className="h-10 rounded-lg border px-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50">{exporting ? 'Mengekspor...' : 'Unduh CSV (Excel)'}</button>
        </div>
      </div>
      <div className="mb-4 flex gap-2 print:hidden"><label className="flex h-10 items-center gap-2 rounded-lg border bg-white px-3 text-sm"><CalendarDays size={16} /><span className="sr-only">Pilih periode laporan</span><input aria-label="Periode laporan" type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="border-0 bg-transparent" /></label></div>
      {failed && <div role="alert" className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">Laporan gagal dimuat dari server. Periksa koneksi, lalu muat ulang halaman.</div>}
      {exportError && <p role="alert" className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{exportError}</p>}
      <div className="grid gap-4 sm:grid-cols-3">{[['Pemasukan', summary.data?.income], ['Pengeluaran', summary.data?.expense], ['Saldo Bersih', summary.data?.balance]].map(([label, amount]) => <article key={String(label)} className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold">{summary.isLoading || summary.isError ? '—' : formatCurrencyIDR(amount ?? 0)}</p></article>)}</div>
      <article className="mt-4 rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Arus Kas — {monthLabel}</h2>{cashFlow.isLoading ? <div className="grid h-64 place-items-center text-sm text-slate-500">Memuat arus kas...</div> : cashFlow.isError ? <div role="alert" className="grid h-64 place-items-center text-sm text-rose-700">Data arus kas tidak dapat dimuat.</div> : hasData ? <div className="mt-5 h-[320px]"><ResponsiveContainer><LineChart data={cashFlow.data}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="date" tickFormatter={(value: string) => formatDateID(value).replace(/\s+\d{4}$/, '')} /><YAxis tickFormatter={(value) => `${Number(value) / 1000000} jt`} /><Tooltip labelFormatter={(value) => formatDateID(String(value))} formatter={(value) => formatCurrencyIDR(Number(value))} /><Legend /><Line name="Pemasukan" type="monotone" dataKey="income" stroke="#178252" strokeWidth={3} dot={false} /><Line name="Pengeluaran" type="monotone" dataKey="expense" stroke="#f43f5e" strokeWidth={3} dot={false} /></LineChart></ResponsiveContainer></div> : <div className="grid h-64 place-items-center text-center text-sm text-slate-500"><p>Belum ada transaksi pada {monthLabel}.</p></div>}</article>
      <div className="mt-4 grid gap-4 lg:grid-cols-2"><article className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Pengeluaran per Kategori</h2>{categoryExpenses.isLoading ? <p className="py-8 text-center text-sm text-slate-500">Memuat pengeluaran...</p> : categoryExpenses.isError ? <p role="alert" className="py-8 text-center text-sm text-rose-700">Data kategori tidak dapat dimuat.</p> : categoryExpenses.data?.length ? <div className="mt-4 divide-y">{categoryExpenses.data.map((item) => <div key={item.name} className="flex items-center justify-between py-3 text-sm"><span className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: item.colorHex }} />{item.name}</span><span className="font-bold">{formatCurrencyIDR(item.amount)}</span></div>)}</div> : <p className="py-8 text-center text-sm text-slate-500">Belum ada pengeluaran yang tercatat.</p>}</article><article className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Rincian Transaksi</h2>{transactions.isLoading ? <p className="py-8 text-center text-sm text-slate-500">Memuat transaksi...</p> : transactions.isError ? <p role="alert" className="py-8 text-center text-sm text-rose-700">Data transaksi tidak dapat dimuat.</p> : transactions.data?.length ? <div className="mt-4 max-h-72 divide-y overflow-y-auto">{transactions.data.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm"><div className="min-w-0"><p className="truncate font-semibold">{item.description}</p><p className="text-xs text-slate-500">{formatDateID(item.transactionDate)} · {item.category.name}</p></div><span className={`shrink-0 font-bold ${item.transactionType === 'INCOME' ? 'text-emerald-700' : 'text-rose-700'}`}>{item.transactionType === 'INCOME' ? '+' : '−'} {formatCurrencyIDR(item.amount)}</span></div>)}</div> : <p className="py-8 text-center text-sm text-slate-500">Belum ada transaksi pada periode ini.</p>}</article></div>
    </section>
  )
}
