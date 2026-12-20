import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Comment } from '../types'
import { api } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import { errMsg, timeAgo } from '../utils'
import { Avatar } from './Avatar'
import { IconTrash } from './Icons'

/** Post yoki video izohlari: ro'yxat + yozish formasi. */
export function Comments({ target, kind, onCount }: { target: string; kind: 'post' | 'video'; onCount?: (delta: number) => void }) {
  const { user } = useAuth()
  const toast = useToast()
  const [list, setList] = useState<Comment[] | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let live = true
    ;(kind === 'post' ? api.postComments(target) : api.videoComments(target))
      .then((p) => live && setList(p.items))
      .catch((e) => { if (live) { setList([]); toast(errMsg(e)) } })
    return () => { live = false }
  }, [target, kind, toast])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    setBusy(true)
    try {
      const c = await (kind === 'post' ? api.addPostComment(target, text) : api.addVideoComment(target, text))
      setList((l) => [...(l ?? []), c])
      setText('')
      onCount?.(1)
    } catch (err) { toast(errMsg(err)) } finally { setBusy(false) }
  }

  const remove = async (id: string) => {
    try {
      await api.deleteComment(id)
      setList((l) => l?.filter((c) => c.id !== id) ?? null)
      onCount?.(-1)
    } catch (err) { toast(errMsg(err)) }
  }

  return (
    <div className="comments">
      {list === null ? (
        <div className="stack" style={{ padding: '8px 0' }}><div className="skeleton sk-line" style={{ width: '70%' }} /><div className="skeleton sk-line" style={{ width: '45%' }} /></div>
      ) : list.length === 0 ? <p className="muted small" style={{ padding: '4px 0' }}>Hali izoh yo'q. Birinchi bo'ling!</p> : (
        <ul>
          {list.map((c) => (
            <li key={c.id} className="comment">
              <Avatar user={c.author} size={28} />
              <div className="comment-body">
                <div className="comment-head"><Link to={`/profil/${c.author.username}`} className="name">{c.author.full_name}</Link> <span className="muted small">· {timeAgo(c.created_at)}</span></div>
                <p>{c.text}</p>
              </div>
              {user?.username === c.author.username && <button className="icon-btn" onClick={() => remove(c.id)} aria-label="Izohni o'chirish"><IconTrash width={15} height={15} /></button>}
            </li>
          ))}
        </ul>
      )}
      {user ? (
        <form className="comment-form" onSubmit={submit}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Izoh yozing…" maxLength={1000} aria-label="Izoh" />
          <button className="btn btn-sm" style={{ height: 36 }} disabled={busy || !text.trim()}>Yuborish</button>
        </form>
      ) : <p className="small muted" style={{ marginTop: 8 }}><Link to="/kirish" className="text-link">Kiring</Link>, izoh qoldirish uchun.</p>}
    </div>
  )
}
