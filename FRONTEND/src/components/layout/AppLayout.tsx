import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { BarChart3, Bell, CalendarDays, Check, ChevronDown, LayoutDashboard, Menu, Plus, Settings, Tags, WalletCards, X } from 'lucide-react'
import { api } from '../../services/api'
import { useBusinessStore } from '../../stores/business'
import { formatCurrencyIDR } from '../../utils/format'
import { getMonthRange } from '../../utils/period'
import type { Budget, PaginatedResponse } from '../../types/api'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transaksi', icon: WalletCards },
  { to: '/categories', label: 'Kategori', icon: Tags },
  { to: '/reports', label: 'Laporan', icon: BarChart3 },
  { to: '/budgets', label: 'Anggaran', icon: WalletCards },
  { to: '/settings', label: 'Pengaturan', icon: Settings },
] as const

export function AppLayout() {
  const [open, setOpen] = useState(false)
  const [businessMenuOpen, setBusinessMenuOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const activeBusinessId = useBusinessStore((state) => state.activeBusinessId)
  const setActiveBusinessId = useBusinessStore((state) => state.setActiveBusinessId)
  const activeMonth = useBusinessStore((state) => state.activeMonth)
  const setActiveMonth = useBusinessStore((state) => state.setActiveMonth)
  const businesses = useQuery({
    queryKey: ['businesses'],
    queryFn: async () => (await api.get<{ data: Array<{ id: string; name: string; role: string }> }>('/businesses')).data.data,
  })
  const user = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => (await api.get<{ data: { name: string; email: string } }>('/auth/me')).data.data,
  })
  const activeBusiness = businesses.data?.find((business) => business.id === activeBusinessId) ?? businesses.data?.[0]
  const budgets = useQuery({
    queryKey: ['budgets', activeBusiness?.id],
    queryFn: async () => (await api.get<PaginatedResponse<Budget>>('/budgets', { params: { businessId: activeBusiness?.id, page: 1, limit: 100 } })).data.data.items,
    enabled: Boolean(activeBusiness?.id),
  })
  const active = links.find((link) => link.to === '/' ? location.pathname === '/' : location.pathname.startsWith(link.to))
  const range = getMonthRange(activeMonth)
  const alerts = (budgets.data ?? []).filter((budget) => {
    const amount = Number(budget.amount)
    const percentage = amount > 0 ? Number(budget.usedAmount) / amount * 100 : 0
    return budget.periodStart <= range.endDate &&
      budget.periodEnd >= range.startDate &&
      percentage >= Number(budget.alertThresholdPercent)
  })

  async function logout() {
    try {
      await api.post('/auth/logout')
      setActiveBusinessId(null)
      await queryClient.clear()
      navigate('/login', { replace: true })
    } catch {
      setLogoutError('Tidak dapat keluar karena server tidak merespons. Coba lagi.')
    }
  }

  return (
    <div className="min-h-screen bg-[#f5faf7] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[240px] flex-col border-r border-slate-200 bg-white md:flex print:hidden">
        <div className="flex h-[72px] items-center gap-3 border-b border-slate-100 px-5">
          <div className="grid size-10 place-items-center rounded-lg bg-emerald-600 text-white"><BarChart3 size={20} /></div>
          <div><div className="font-bold">UMKM Finance</div><div className="text-[10px] font-bold tracking-wider text-slate-400">KEUANGAN USAHA</div></div>
        </div>
        <nav className="flex-1 p-4">
          <p className="mb-2 px-3 text-[10px] font-bold tracking-[.18em] text-slate-400">RUANG KERJA</p>
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `mb-1 flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold ${isActive ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'}`}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-100 p-4 print:hidden">
          <p className="mb-2 px-1 text-[10px] font-bold tracking-[.16em] text-slate-400">USAHA AKTIF</p>
          <button type="button" aria-expanded={businessMenuOpen} aria-haspopup="listbox" disabled={!businesses.data || businesses.data.length < 2} onClick={() => setBusinessMenuOpen((value) => !value)} className="flex w-full items-center gap-3 rounded-lg border border-slate-200 p-3 text-left disabled:cursor-default">
            <div className="grid size-8 place-items-center rounded-md bg-emerald-50 text-emerald-700"><WalletCards size={16} /></div>
            <div className="min-w-0 flex-1"><div className="truncate text-xs font-bold">{activeBusiness?.name ?? 'Usaha Anda'}</div><div className="text-[11px] text-slate-500">{activeBusiness?.role ?? 'Owner'}</div></div><ChevronDown size={15} />
          </button>
          {businessMenuOpen && businesses.data && businesses.data.length > 1 && <div role="listbox" aria-label="Pilih usaha" className="mt-2 space-y-1 rounded-lg border border-slate-200 bg-white p-1 shadow-sm">{businesses.data.map((business) => <button type="button" role="option" aria-selected={business.id === activeBusiness?.id} key={business.id} onClick={() => { setActiveBusinessId(business.id); setBusinessMenuOpen(false) }} className="flex w-full items-center gap-2 truncate rounded-md px-3 py-2 text-left text-xs text-slate-600 hover:bg-slate-50">{business.id === activeBusiness?.id ? <Check size={14} className="text-emerald-700" /> : <span className="w-[14px]" />}{business.name}</button>)}</div>}
          <div className="mt-3 flex items-center gap-3 border-t border-slate-100 pt-3">
            <div className="grid size-8 place-items-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">{user.data?.name.slice(0, 1).toUpperCase() ?? 'U'}</div>
            <div className="min-w-0 flex-1"><div className="truncate text-xs font-bold">{user.data?.name ?? 'Pengguna'}</div><div className="truncate text-[11px] text-slate-500">{user.data?.email ?? ''}</div></div>
            <button onClick={() => void logout()} className="text-xs font-semibold text-slate-500 hover:text-rose-600">Keluar</button>
          </div>
        </div>
      </aside>

      <div className="md:pl-[240px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-4 md:px-7 print:hidden">
          <div className="flex items-center gap-3">
            <button className="grid size-9 place-items-center rounded-lg border md:hidden" onClick={() => setOpen(true)} aria-label="Buka menu"><Menu size={18} /></button>
            <div className="text-sm text-slate-400"><span className="hidden sm:inline">Ruang kerja / </span><span className="font-bold text-slate-900">{active?.label ?? 'UMKM Finance'}</span></div>
          </div>
          <div className="flex items-center gap-2">
            <label className="hidden h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-semibold sm:flex"><CalendarDays size={16} /><span className="sr-only">Pilih periode keuangan</span><input aria-label="Pilih periode keuangan" type="month" value={activeMonth} onChange={(event) => setActiveMonth(event.target.value)} className="w-[132px] border-0 bg-transparent p-0 text-sm font-semibold" /></label>
            <div className="relative">
              <button type="button" onClick={() => setNotificationsOpen((value) => !value)} aria-label="Peringatan anggaran" aria-expanded={notificationsOpen} aria-haspopup="dialog" className="relative grid size-10 place-items-center rounded-lg border border-slate-200"><Bell size={18} />{alerts.length > 0 && <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-rose-600 text-[10px] font-bold text-white">{alerts.length > 9 ? '9+' : alerts.length}</span>}</button>
              {notificationsOpen && <section role="dialog" aria-label="Peringatan anggaran" className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-slate-200 bg-white p-4 shadow-xl"><div className="mb-3 flex items-center justify-between"><h2 className="font-bold">Peringatan anggaran</h2><button type="button" aria-label="Tutup peringatan" onClick={() => setNotificationsOpen(false)} className="grid size-7 place-items-center rounded border"><X size={15} /></button></div>{budgets.isLoading ? <p className="text-sm text-slate-500">Memuat peringatan...</p> : budgets.isError ? <p role="alert" className="text-sm text-rose-700">Peringatan gagal dimuat. Coba muat ulang halaman.</p> : alerts.length ? <ul className="space-y-3">{alerts.map((budget) => { const amount = Number(budget.amount); const percentage = amount > 0 ? Math.round(Number(budget.usedAmount) / amount * 100) : 0; return <li key={budget.id} className="border-t pt-3 first:border-0 first:pt-0"><p className="text-sm font-semibold">{budget.category.name} · {percentage}%</p><p className="mt-1 text-xs text-slate-500">{formatCurrencyIDR(budget.usedAmount)} dari {formatCurrencyIDR(budget.amount)} untuk periode ini</p></li> })}</ul> : <p className="text-sm text-slate-500">Belum ada anggaran yang melewati batas peringatan pada periode ini.</p>}</section>}
            </div>
            <NavLink to="/transactions/new" className="flex h-10 items-center gap-2 rounded-lg bg-emerald-700 px-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-800"><Plus size={17} /><span className="hidden sm:inline">Tambah Transaksi</span></NavLink>
          </div>
        </header>
        <main className="mx-auto max-w-[1400px] px-4 py-6 pb-24 md:px-7 md:py-8 md:pb-8">
          {logoutError && <p role="alert" className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{logoutError}</p>}
          <Outlet />
        </main>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button className="absolute inset-0 bg-slate-950/30" onClick={() => setOpen(false)} aria-label="Tutup menu" />
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-white p-4 shadow-xl">
            <div className="mb-6 flex items-center justify-between"><span className="font-bold">UMKM Finance</span><button className="grid size-9 place-items-center" onClick={() => setOpen(false)}><X size={18} /></button></div>
            {links.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => `mb-1 flex h-12 items-center gap-3 rounded-lg px-3 text-sm font-semibold ${isActive ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600'}`}><Icon size={18} />{label}</NavLink>)}
          </aside>
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-t border-slate-200 bg-white px-2 md:hidden print:hidden">
        {links.filter((link) => ['/', '/transactions', '/reports'].includes(link.to)).map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `flex min-w-16 flex-col items-center gap-1 text-[10px] font-bold ${isActive ? 'text-emerald-700' : 'text-slate-500'}`}><Icon size={18} /><span>{label}</span></NavLink>
        ))}
        <button onClick={() => setOpen(true)} className="flex min-w-16 flex-col items-center gap-1 text-[10px] font-bold text-slate-500"><Menu size={18} /><span>Menu</span></button>
      </nav>
    </div>
  )
}
