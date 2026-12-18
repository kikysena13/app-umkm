import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { Plus, X } from 'lucide-react'
import { api } from '../../services/api'
import { useBusinessStore } from '../../stores/business'
import type { ApiResponse, Business, MemberRole, User } from '../../types/api'

type BusinessMember = { id: string; role: MemberRole; joinedAt: string; user: User }
const roleLabels: Record<MemberRole, string> = { OWNER: 'Owner', ADMIN: 'Admin', CASHIER: 'Kasir', STAFF: 'Staff' }

export function SettingsPage() {
  const businessId = useBusinessStore((state) => state.activeBusinessId)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'ADMIN' | 'CASHIER' | 'STAFF'>('STAFF')
  const [invitationUrl, setInvitationUrl] = useState('')
  const business = useQuery({
    queryKey: ['business', businessId],
    queryFn: async () => (await api.get<ApiResponse<Business>>(`/businesses/${businessId}`)).data.data,
    enabled: Boolean(businessId),
  })
  const createInvitation = useMutation({
    mutationFn: async () => {
      if (!businessId) throw new Error('Pilih usaha aktif terlebih dahulu')
      return (await api.post<ApiResponse<{ email: string; role: 'ADMIN' | 'CASHIER' | 'STAFF'; token: string }>>(
        `/businesses/${businessId}/invitations`,
        { email: inviteEmail.trim().toLowerCase(), role: inviteRole },
      )).data.data
    },
    onSuccess: (invitation) => {
      setError('')
      setMessage(`Undangan untuk ${invitation.email} siap dibagikan. Tautan berlaku selama 7 hari.`)
      setInvitationUrl(`${window.location.origin}/invitations/accept?token=${invitation.token}`)
    },
    onError: (cause) => setError(isAxiosError<{ message?: string }>(cause)
      ? cause.response?.data.message ?? 'Tidak dapat terhubung ke server. Coba lagi.'
      : 'Undangan gagal dibuat. Coba lagi.'),
  })
  const members = useQuery({
    queryKey: ['business-members', businessId],
    queryFn: async () => (await api.get<ApiResponse<BusinessMember[]>>(`/businesses/${businessId}/members`)).data.data,
    enabled: Boolean(businessId),
  })
  const user = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => (await api.get<ApiResponse<User>>('/users/me')).data.data,
  })
  const canInvite = Boolean(user.data && members.data?.some((member) =>
    member.user.id === user.data?.id && (member.role === 'OWNER' || member.role === 'ADMIN')))
  const updateBusiness = useMutation({
    mutationFn: async (body: { name: string; businessType: string; description: string }) => api.patch(`/businesses/${businessId}`, body),
    onSuccess: async () => {
      setError('')
      setMessage('Profil usaha berhasil diperbarui.')
      await queryClient.invalidateQueries({ queryKey: ['business', businessId] })
      await queryClient.invalidateQueries({ queryKey: ['businesses'] })
    },
    onError: () => setError('Profil usaha gagal diperbarui. Periksa koneksi dan izin akses.'),
  })
  const updateUser = useMutation({
    mutationFn: async (body: { name: string }) => api.patch('/users/me', body),
    onSuccess: async () => {
      setError('')
      setMessage('Profil pengguna berhasil diperbarui.')
      await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
    },
    onError: () => setError('Profil pengguna gagal diperbarui.'),
  })
  const updatePassword = useMutation({
    mutationFn: async (body: { currentPassword: string; newPassword: string }) => api.patch('/users/me/password', body),
    onSuccess: async () => {
      await queryClient.clear()
      navigate('/login', { replace: true })
    },
    onError: () => setError('Password saat ini tidak sesuai atau password baru tidak valid.'),
  })

  function submitBusiness(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    updateBusiness.mutate({ name: String(form.get('name')).trim(), businessType: String(form.get('businessType')).trim(), description: String(form.get('description')).trim() })
  }
  function submitUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    updateUser.mutate({ name: String(form.get('name')).trim() })
  }
  function submitPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const newPassword = String(form.get('newPassword'))
    if (newPassword.length < 8) {
      setError('Password baru minimal 8 karakter.')
      return
    }
    updatePassword.mutate({ currentPassword: String(form.get('currentPassword')), newPassword })
  }
  function submitInvitation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    createInvitation.mutate()
  }
  async function copyInvitation() {
    try {
      await navigator.clipboard.writeText(invitationUrl)
      setMessage('Tautan undangan berhasil disalin.')
    } catch {
      setError('Tautan tidak dapat disalin otomatis. Salin tautan dari kotak teks.')
    }
  }

  return (
    <section>
      <div className="mb-6"><p className="text-[11px] font-bold tracking-[.18em] text-emerald-700">KONFIGURASI</p><h1 className="mt-1 text-3xl font-bold">Pengaturan</h1><p className="mt-1 text-sm text-slate-500">Profil dan anggota usaha yang sedang dipilih.</p></div>
      {message && <p className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>}
      {error && <p role="alert" className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {(business.isError || members.isError || user.isError) && <p role="alert" className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">Sebagian pengaturan gagal dimuat dari server. Muat ulang halaman untuk mencoba kembali.</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="mb-5 font-bold">Profil Usaha</h2>{business.isLoading ? <p className="text-sm text-slate-500">Memuat profil usaha...</p> : business.data && <form key={business.data.id} onSubmit={submitBusiness}><label htmlFor="business-name" className="mb-1 block text-sm font-semibold">Nama usaha</label><input id="business-name" name="name" required maxLength={150} className="mb-4 h-11 w-full rounded-lg border px-3" defaultValue={business.data.name} /><label htmlFor="business-type" className="mb-1 block text-sm font-semibold">Jenis usaha</label><input id="business-type" name="businessType" maxLength={100} className="mb-4 h-11 w-full rounded-lg border px-3" defaultValue={business.data.businessType ?? ''} /><label htmlFor="business-description" className="mb-1 block text-sm font-semibold">Deskripsi</label><textarea id="business-description" name="description" className="h-24 w-full rounded-lg border p-3" defaultValue={business.data.description ?? ''} /><button disabled={updateBusiness.isPending} className="mt-4 h-10 rounded-lg bg-emerald-700 px-4 text-sm font-bold text-white disabled:opacity-50">{updateBusiness.isPending ? 'Menyimpan...' : 'Simpan perubahan'}</button></form>}</article>
        <article className="rounded-xl border border-slate-200 bg-white p-5"><div className="mb-5 flex items-center justify-between"><h2 className="font-bold">Anggota Tim</h2>{canInvite ? <button type="button" onClick={() => { setError(''); setMessage(''); setInviteEmail(''); setInvitationUrl(''); setInviteOpen(true) }} className="flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-bold"><Plus size={14} /> Undang Anggota</button> : <span className="text-xs text-slate-500">Undangan hanya untuk owner/admin</span>}</div>{members.isLoading ? <p className="text-sm text-slate-500">Memuat anggota...</p> : members.data?.length ? members.data.map((member) => <div key={member.id} className="flex items-center gap-3 border-t py-3 first:border-0"><div className="grid size-9 place-items-center rounded-full bg-slate-100 text-xs font-bold">{member.user.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{member.user.name}</p><p className="truncate text-xs text-slate-500">{member.user.email}</p></div><span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">{roleLabels[member.role]}</span></div>) : <p className="py-8 text-center text-sm text-slate-500">Belum ada anggota pada usaha ini.</p>}</article>
        <article className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="mb-5 font-bold">Profil Pengguna</h2>{user.isLoading ? <p className="text-sm text-slate-500">Memuat profil...</p> : user.data && <form onSubmit={submitUser}><label htmlFor="user-name" className="mb-1 block text-sm font-semibold">Nama</label><input id="user-name" name="name" required minLength={2} className="mb-4 h-11 w-full rounded-lg border px-3" defaultValue={user.data.name} /><label htmlFor="user-email" className="mb-1 block text-sm font-semibold">Email</label><input id="user-email" type="email" disabled className="mb-4 h-11 w-full rounded-lg border bg-slate-50 px-3 text-slate-500" value={user.data.email} /><button disabled={updateUser.isPending} className="h-10 rounded-lg bg-emerald-700 px-4 text-sm font-bold text-white disabled:opacity-50">{updateUser.isPending ? 'Menyimpan...' : 'Simpan profil'}</button></form>}</article>
        <article className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="mb-5 font-bold">Keamanan</h2><form onSubmit={submitPassword}><label htmlFor="current-password" className="mb-1 block text-sm font-semibold">Password saat ini</label><input id="current-password" name="currentPassword" type="password" required minLength={8} autoComplete="current-password" className="mb-3 h-11 w-full rounded-lg border px-3" /><label htmlFor="new-password" className="mb-1 block text-sm font-semibold">Password baru</label><input id="new-password" name="newPassword" type="password" required minLength={8} autoComplete="new-password" className="mb-4 h-11 w-full rounded-lg border px-3" /><button disabled={updatePassword.isPending} className="h-10 rounded-lg border px-4 text-sm font-bold disabled:opacity-50">{updatePassword.isPending ? 'Memproses...' : 'Ganti password'}</button></form></article>
      </div>
      {inviteOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/30 p-4"><section role="dialog" aria-modal="true" aria-labelledby="invite-title" className="w-full max-w-[440px] rounded-xl bg-white p-6 shadow-xl"><div className="mb-5 flex items-center justify-between"><h2 id="invite-title" className="text-xl font-bold">Undang anggota</h2><button type="button" onClick={() => setInviteOpen(false)} aria-label="Tutup" className="grid size-9 place-items-center rounded-lg border"><X size={18} /></button></div>{invitationUrl ? <><p className="mb-3 text-sm text-slate-600">Kirim tautan ini kepada orang yang diundang. Mereka harus masuk atau mendaftar dengan email <strong>{inviteEmail || 'yang diundang'}</strong>.</p><label htmlFor="invitation-link" className="mb-1 block text-sm font-semibold">Tautan undangan</label><input id="invitation-link" readOnly value={invitationUrl} onFocus={(event) => event.currentTarget.select()} className="mb-4 h-11 w-full rounded-lg border bg-slate-50 px-3 text-xs" /><div className="flex gap-3"><button type="button" onClick={() => void copyInvitation()} className="h-11 flex-1 rounded-lg bg-emerald-700 font-bold text-white">Salin tautan</button><button type="button" onClick={() => { setInvitationUrl(''); setMessage(''); setError('') }} className="h-11 flex-1 rounded-lg border font-bold">Undang lagi</button></div></> : <form onSubmit={submitInvitation}><label htmlFor="invite-email" className="mb-1 block text-sm font-semibold">Email anggota</label><input id="invite-email" type="email" required value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} className="mb-4 h-11 w-full rounded-lg border px-3" placeholder="anggota@contoh.id" /><label htmlFor="invite-role" className="mb-1 block text-sm font-semibold">Peran</label><select id="invite-role" value={inviteRole} onChange={(event) => setInviteRole(event.target.value as 'ADMIN' | 'CASHIER' | 'STAFF')} className="mb-4 h-11 w-full rounded-lg border px-3"><option value="STAFF">Staf</option><option value="CASHIER">Kasir</option><option value="ADMIN">Admin</option></select><p className="mb-4 text-xs text-slate-500">Tautan berlaku selama 7 hari dan hanya dapat digunakan oleh akun dengan email ini.</p>{error && <p role="alert" className="mb-4 text-sm text-rose-600">{error}</p>}<div className="flex gap-3"><button type="button" onClick={() => setInviteOpen(false)} className="h-11 flex-1 rounded-lg border font-bold">Batal</button><button disabled={createInvitation.isPending} className="h-11 flex-1 rounded-lg bg-emerald-700 font-bold text-white disabled:opacity-50">{createInvitation.isPending ? 'Membuat...' : 'Buat tautan'}</button></div></form>}</section></div>}
    </section>
  )
}
