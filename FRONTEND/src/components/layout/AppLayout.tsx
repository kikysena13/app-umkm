import { NavLink, Outlet } from 'react-router-dom'

const links = [
  ['/transactions', 'Transaksi'],
  ['/categories', 'Kategori'],
  ['/reports', 'Laporan'],
  ['/settings', 'Pengaturan'],
]

export function AppLayout() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b bg-white">
        <nav className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-4">
          <NavLink to="/" className="font-bold">UMKM Finance</NavLink>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} className="text-sm text-slate-600 hover:text-slate-950">
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-10"><Outlet /></main>
    </div>
  )
}
