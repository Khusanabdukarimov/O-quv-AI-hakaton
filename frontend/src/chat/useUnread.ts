import { useEffect, useState } from 'react'
import { useAuth } from '../auth'
import { chatApi } from './api'
import { onChat, restartStream, streamUp } from './stream'

/** Jonli o'qilmagan xabarlar soni (SSE hodisalarida darhol yangilanadi; oqim uzilsa 10 s fallback). */
export function useUnread() {
  const { user } = useAuth()
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!user) return
    let live = true
    const load = () => chatApi.unread().then((c) => live && setN(c)).catch(() => {})
    restartStream()
    load()
    const off = onChat((e) => {
      if (e.type === 'message' && e.message.sender_id !== user.id) setN((x) => x + 1)
      if (e.type === 'read' || (e.type === 'status' && e.up)) load()
    })
    const poll = setInterval(() => { if (!streamUp()) load() }, 10000)
    return () => { live = false; off(); clearInterval(poll) }
  }, [user])
  return user ? n : 0
}

