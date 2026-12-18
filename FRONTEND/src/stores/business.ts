import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type BusinessState = {
  activeBusinessId: string | null
  activeMonth: string
  setActiveBusinessId: (id: string | null) => void
  setActiveMonth: (month: string) => void
}

function currentMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export const useBusinessStore = create<BusinessState>()(persist((set) => ({
  activeBusinessId: null,
  activeMonth: currentMonth(),
  setActiveBusinessId: (activeBusinessId) => set({ activeBusinessId }),
  setActiveMonth: (activeMonth) => set({ activeMonth }),
}), { name: 'umkm-finance-workspace' }))
