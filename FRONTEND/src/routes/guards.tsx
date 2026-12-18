import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { api } from '../services/api'
import { useBusinessStore } from '../stores/business'

type User = { id: string; name: string; email: string }
type Business = { id: string; name: string; role: 'OWNER' | 'ADMIN' | 'CASHIER' | 'STAFF' }

function LoadingScreen() {
  return <main className="grid min-h-screen place-items-center bg-slate-50"><p className="animate-pulse text-sm font-semibold text-slate-500">Memeriksa sesi Anda...</p></main>
}

function ConnectionError({ retry }: { retry: () => void }) {
  return <main className="grid min-h-screen place-items-center bg-slate-50 p-6"><section className="max-w-md rounded-xl border bg-white p-6 text-center"><h1 className="text-xl font-bold">Tidak dapat terhubung ke server</h1><p className="mt-2 text-sm text-slate-600">Periksa apakah backend aktif, lalu coba lagi.</p><button onClick={retry} className="mt-5 h-10 rounded-lg bg-emerald-700 px-4 text-sm font-bold text-white">Coba lagi</button></section></main>
}

export function RequireAuth() {
  const location = useLocation()
  const auth = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => (await api.get<{ data: User }>('/auth/me')).data.data,
  })

  if (auth.isLoading) return <LoadingScreen />
  if (auth.isError) {
    if (isAxiosError(auth.error) && auth.error.response?.status === 401) return <Navigate to="/login" state={{ from: `${location.pathname}${location.search}` }} replace />
    return <ConnectionError retry={() => void auth.refetch()} />
  }
  return <Outlet />
}

export function RequireBusiness() {
  const activeBusinessId = useBusinessStore((state) => state.activeBusinessId)
  const setActiveBusinessId = useBusinessStore((state) => state.setActiveBusinessId)
  const businesses = useQuery({
    queryKey: ['businesses'],
    queryFn: async () => (await api.get<{ data: Business[] }>('/businesses')).data.data,
  })

  useEffect(() => {
    if (!businesses.data?.length) return
    if (!businesses.data.some((business) => business.id === activeBusinessId)) {
      setActiveBusinessId(businesses.data[0].id)
    }
  }, [activeBusinessId, businesses.data, setActiveBusinessId])

  if (businesses.isLoading) return <LoadingScreen />
  if (businesses.isError) return <ConnectionError retry={() => void businesses.refetch()} />
  if (!businesses.data?.length) return <Navigate to="/onboarding" replace />
  if (!businesses.data.some((business) => business.id === activeBusinessId)) return <LoadingScreen />
  return <Outlet />
}

export type { Business, User }
