import { useState } from 'react'

/** the same rule NavLink uses: `end` matches the path exactly, the rest match it and everything under it */
export const isOn = (path: string, to: string, end?: boolean) => (end ? path === to : path === to || path.startsWith(to + '/'))

const SIDE_KEY = 'oquv.side'
const firstOpen = () => {
  const kept = localStorage.getItem(SIDE_KEY)
  return kept ? kept !== 'closed' : window.innerWidth >= 1100
}

/** the open state, kept on this device */
export function useSideOpen() {
  const [open, setOpen] = useState(firstOpen)
  const set = (v: boolean) => { localStorage.setItem(SIDE_KEY, v ? 'open' : 'closed'); setOpen(v) }
  return [open, set] as const
}

