import { Link } from 'react-router-dom'
import type { UserBrief } from '../types'
import { mediaUrl } from '../api'
import { initials } from '../utils'

export function Avatar({ user, size = 40, link = true }: { user: Pick<UserBrief, 'username' | 'full_name' | 'avatar_color' | 'avatar_url'>; size?: number; link?: boolean }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.38), background: user.avatar_color || '#3e63dd' }
  const inner = user.avatar_url
    ? <img className="avatar" style={style} src={mediaUrl(user.avatar_url)} alt={user.full_name} />
    : <span className="avatar" style={style} aria-hidden>{initials(user.full_name || user.username)}</span>
  return link ? <Link to={`/profil/${user.username}`} aria-label={`${user.full_name} profili`} className="avatar-link">{inner}</Link> : inner
}
