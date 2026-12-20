import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { User } from './types'
import { api, apiMode, getToken, setToken, type ApiMode } from './api'
import type { RegisterInput } from './api/types'

interface AuthCtx {
  user: User | null
  ready: boolean
  mode: ApiMode | null
  login(username: string, password: string): Promise<void>
  register(input: RegisterInput): Promise<void>
  logout(): void
  setUser(u: User): void
}

const Ctx = createContext<AuthCtx>(null as never)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [mode, setMode] = useState<ApiMode | null>(null)

  useEffect(() => {
    apiMode().then(async (m) => {
      setMode(m)
      const t = getToken()
      // Demo tokeni serverda, server tokeni demoda ishlamaydi
      if (t && (m === 'demo') === t.startsWith('mock:')) {
        try { setUser(await api.me()) } catch { setToken(null) }
      } else if (t) setToken(null)
      setReady(true)
    })
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    const r = await api.login(username, password)
    setToken(r.token)
    setUser(r.user)
  }, [])
  const register = useCallback(async (input: RegisterInput) => {
    const r = await api.register(input)
    setToken(r.token)
    setUser(r.user)
  }, [])
  const logout = useCallback(() => { setToken(null); setUser(null) }, [])

  return <Ctx.Provider value={{ user, ready, mode, login, register, logout, setUser }}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)
