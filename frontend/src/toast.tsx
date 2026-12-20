import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

const Ctx = createContext<(msg: string) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState('')
  const [on, setOn] = useState(false)
  const t = useRef<number | undefined>(undefined)
  const show = useCallback((m: string) => {
    setMsg(m); setOn(true)
    clearTimeout(t.current)
    t.current = window.setTimeout(() => setOn(false), 2000)
  }, [])
  return (
    <Ctx.Provider value={show}>
      {children}
      <div className={'toast' + (on ? ' show' : '')} role="status" aria-live="polite">{msg}</div>
    </Ctx.Provider>
  )
}

export const useToast = () => useContext(Ctx)
