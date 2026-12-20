import type { Api } from './types'
import { backendAlive, httpApi } from './http'
import { mockApi } from './mock'

export type ApiMode = 'server' | 'demo'

let modePromise: Promise<ApiMode> | null = null

/** Backend ishlasa — server, aks holda demo (mock) rejim. VITE_USE_MOCK=true bo'lsa doim demo. */
export function apiMode(): Promise<ApiMode> {
  if (!modePromise) {
    modePromise = import.meta.env.VITE_USE_MOCK === 'true' ? Promise.resolve('demo') : backendAlive().then((ok) => (ok ? 'server' : 'demo'))
  }
  return modePromise
}

// Har bir metod chaqirilganda tegishli implementatsiyaga yo'naltiriladi.
export const api = new Proxy({} as Api, {
  get: (_t, key: keyof Api) =>
    async (...args: unknown[]) => {
      const impl = (await apiMode()) === 'server' ? httpApi : mockApi
      return (impl[key] as (...a: unknown[]) => unknown)(...args)
    },
})

export { ApiError } from './types'
export { mediaUrl } from './http'
export { getToken, setToken } from './token'
