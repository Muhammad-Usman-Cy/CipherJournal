import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

import { createKdfMetadata, deriveKeyRing } from '../crypto/keyManagement'
import { api } from '../services/api'
import type { KeyRing } from '../types'

type AuthContextValue = {
  email: string | null
  keys: KeyRing | null
  busy: boolean
  register: (email: string, password: string) => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState<string | null>(null)
  const [keys, setKeys] = useState<KeyRing | null>(null)
  const [busy, setBusy] = useState(false)

  const register = useCallback(async (nextEmail: string, password: string) => {
    setBusy(true)
    try {
      const kdf = createKdfMetadata()
      const nextKeys = await deriveKeyRing(password, kdf)
      await api.register(nextEmail, nextKeys.authVerifier, kdf)
      setEmail(nextEmail.toLowerCase())
      setKeys(nextKeys)
    } finally {
      setBusy(false)
    }
  }, [])

  const login = useCallback(async (nextEmail: string, password: string) => {
    setBusy(true)
    try {
      const kdf = await api.bootstrap(nextEmail)
      const nextKeys = await deriveKeyRing(password, kdf)
      await api.login(nextEmail, nextKeys.authVerifier)
      setEmail(nextEmail.toLowerCase())
      setKeys(nextKeys)
    } finally {
      setBusy(false)
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.logout()
    } finally {
      setKeys(null)
      setEmail(null)
    }
  }, [])

  const value = useMemo(() => ({ email, keys, busy, register, login, logout }), [email, keys, busy, register, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('AuthProvider is missing')
  return value
}

