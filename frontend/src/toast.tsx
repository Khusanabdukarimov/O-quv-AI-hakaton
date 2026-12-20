import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

/**
 * Sonner uslubidagi toast: pastdan kiradi, ustma-ust taxlanadi (eng ko'pi 3 ta ko'rinadi).
 * Keyframe emas, transition — tez-tez qo'shilganda animatsiya uzilmay qayta yo'naladi.
 */
interface T { id: number; msg: string; mounted: boolean; removed: boolean }
const Ctx = createContext<(msg: string) => void>(() => {})
const VISIBLE = 3
const LIFETIME = 3200

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<T[]>([])
  const seq = useRef(0)

  const remove = useCallback((id: number) => {
    setList((l) => l.map((t) => (t.id === id ? { ...t, removed: true } : t)))
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 400)
  }, [])

  const show = useCallback((msg: string) => {
    const id = ++seq.current
    setList((l) => [...l, { id, msg, mounted: false, removed: false }])
    requestAnimationFrame(() => requestAnimationFrame(() => setList((l) => l.map((t) => (t.id === id ? { ...t, mounted: true } : t)))))
    setTimeout(() => remove(id), LIFETIME)
  }, [remove])

  return (
    <Ctx.Provider value={show}>
      {children}
      <section className="toaster" aria-live="polite" aria-label="Bildirishnomalar">
        {list.map((t, idx) => {
          const i = list.length - 1 - idx
          return <Toast key={t.id} t={t} i={i} />
        })}
      </section>
    </Ctx.Provider>
  )
}

function Toast({ t, i }: { t: T; i: number }) {
  return (
    <div className="toast" role="status" data-mounted={t.mounted} data-removed={t.removed} data-hidden={i >= VISIBLE} style={{ ['--i' as string]: i }}>
      <span className="toast-dot" />{t.msg}
    </div>
  )
}

export const useToast = () => useContext(Ctx)
