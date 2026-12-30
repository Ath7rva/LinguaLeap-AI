import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { User } from '../types'

interface AuthState {
  user: User | null
  signIn: (user: User, token: string, refreshToken: string) => void
  setUser: (user: User) => void
  logout: () => void
}

// Tokens live only in localStorage, written here and by the refresh logic in lib/api.ts.
// Keeping a second copy in this store used to overwrite a fresh token with an expired one.
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      signIn: (user, token, refreshToken) => {
        localStorage.setItem('token', token)
        localStorage.setItem('refresh_token', refreshToken)
        set({ user })
      },
      setUser: (user) => set({ user }),
      logout: () => {
        localStorage.removeItem('token')
        localStorage.removeItem('refresh_token')
        set({ user: null })
      },
    }),
    { name: 'lingualeap-auth' }
  )
)
