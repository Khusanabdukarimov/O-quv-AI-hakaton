import { Link } from 'react-router-dom'
import type { Video } from '../types'
import { fmtCount, timeAgo } from '../utils'
import { Avatar } from './Avatar'
import { Poster } from './Poster'

export function VideoCard({ v, compact }: { v: Video; compact?: boolean }) {
  return (
    <div className={'vcard' + (compact ? ' compact' : '')}>
      <Link to={`/videolar/${v.id}`} className="vcard-poster" aria-label={v.title}><Poster v={v} /></Link>
      <div className="vcard-meta">
        {!compact && <Avatar user={v.author} size={32} />}
        <div style={{ minWidth: 0 }}>
          <Link to={`/videolar/${v.id}`} className="vcard-title">{v.title}</Link>
          <div className="vcard-sub">
            <Link to={`/profil/${v.author.username}`}>{v.author.full_name}</Link>
            <div className="num">{fmtCount(v.views)} ko'rish · {timeAgo(v.created_at)}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
