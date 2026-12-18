import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../../services/api'
import { useBusinessStore } from '../../stores/business'
import type { ApiResponse } from '../../types/api'

type AcceptedInvitation = { business: { id: string; name: string }; role: string }

export function AcceptInvitationPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const setActiveBusinessId = useBusinessStore((state) => state.setActiveBusinessId)
  const acceptInvitation = useMutation({
    mutationFn: async () => (await api.post<ApiResponse<AcceptedInvitation>>('/businesses/invitations/accept', { token })).data.data,
    onSuccess: async (result) => {
      setActiveBusinessId(result.business.id)
      await queryClient.invalidateQueries({ queryKey: ['businesses'] })
      navigate('/', { replace: true })
    },
  })

  const error = acceptInvitation.error
    ? isAxiosError<{ message?: string }>(acceptInvitation.error)
      ? acceptInvitation.error.response?.data.message ?? 'Tidak dapat terhubung ke server. Coba lagi.'
      : 'Undangan gagal diterima. Coba lagi.'
    : ''

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-6">
      <section className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-[11px] font-bold tracking-[.18em] text-emerald-700">UNDANGAN USAHA</p>
        <h1 className="mt-2 text-2xl font-bold">Gabung ke usaha</h1>
        <p className="mt-2 text-sm text-slate-600">Terima undangan ini menggunakan akun dengan alamat email yang menerima tautan.</p>
        {!token && <p role="alert" className="mt-4 text-sm text-rose-700">Tautan undangan tidak lengkap. Minta pemilik usaha mengirimkan tautan yang baru.</p>}
        {error && <p role="alert" className="mt-4 text-sm text-rose-700">{error}</p>}
        <button type="button" disabled={!token || acceptInvitation.isPending} onClick={() => acceptInvitation.mutate()} className="mt-6 h-11 w-full rounded-lg bg-emerald-700 font-bold text-white disabled:opacity-50">{acceptInvitation.isPending ? 'Memproses...' : 'Terima undangan'}</button>
      </section>
    </main>
  )
}
