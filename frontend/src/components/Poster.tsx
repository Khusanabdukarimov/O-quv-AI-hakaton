import type { Video } from '../types'
import { mediaUrl } from '../api'
import { fmtDuration } from '../utils'
import { IconPlay } from './Icons'

/** Video uchun poster: rasm bo'lsa rasm, bo'lmasa gradient fon. */
export function Poster({ v, showDuration = true, big }: { v: Video; showDuration?: boolean; big?: boolean }) {
  const bg = v.poster_url ? `center/cover url("${mediaUrl(v.poster_url)}")` : v.poster_gradient || 'linear-gradient(135deg,#2563EB,#0EA5E9)'
  return (
    <div className={'poster' + (big ? ' poster-big' : '')} style={{ background: bg }}>
      {!v.poster_url && <span className="poster-label">{v.subject || 'OquvAI'}</span>}
      <span className="poster-play"><IconPlay filled width={big ? 34 : 22} height={big ? 34 : 22} /></span>
      {showDuration && v.duration_sec > 0 && <span className="poster-dur">{fmtDuration(v.duration_sec)}</span>}
    </div>
  )
}
