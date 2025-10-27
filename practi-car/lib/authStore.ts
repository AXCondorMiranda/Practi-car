// lib/authStore.ts
import { create } from 'zustand'
import { mock } from '@/lib/mockApi'
import type { User } from '@/types'

type AuthState = {
  user: User | null
  loading: boolean
  hydrate: () => Promise<void>
  login: (code: string) => Promise<void>
  logout: () => Promise<void>
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  loading: false,

  hydrate: async () => {
    set({ loading: true })
    try {
      const s = await mock.currentSession()
      if (!s) { set({ user: null }); return }
      const u = await mock.currentUser()
      set({ user: u })
    } finally {
      set({ loading: false })
    }
  },

  login: async (code) => {
    set({ loading: true })
    try {
      const u = await mock.loginWithCode(code)
      set({ user: u })
    } catch (err) {
      // ⬇️ MUY IMPORTANTE: volver a habilitar el botón y PROPAGAR el error
      set({ loading: false })
      throw err
    } finally {
      // si no hubo error, también apagamos aquí
      set((s) => s.user ? { loading: false } : s)
    }
  },

  logout: async () => {
    set({ loading: true })
    try { await mock.logout(); set({ user: null }) }
    finally { set({ loading: false }) }
  },
}))
