import type { SVGProps } from 'react'

const base = (d: React.ReactNode) => (p: SVGProps<SVGSVGElement> & { filled?: boolean }) => {
  const { filled, ...rest } = p
  return <svg viewBox="0 0 24 24" width="20" height="20" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...rest}>{d}</svg>
}

export const IconHeart = base(<path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" />)
export const IconComment = base(<path d="M4 5h16v11H9l-5 4z" />)
export const IconShare = base(<path d="M14 4l7 7-7 7v-4c-6 0-9 2-11 6 0-7 4-11 11-12z" />)
export const IconTrash = base(<><path d="M4 7h16" /><path d="M10 11v6M14 11v6" /><path d="M6 7l1 13h10l1-13" /><path d="M9 7V4h6v3" /></>)
export const IconSearch = base(<><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>)
export const IconPlay = base(<path d="M8 5l11 7-11 7z" />)
export const IconBack = base(<path d="M15 5l-7 7 7 7" />)
export const IconFeed = base(<path d="M4 5h16v11H9l-5 4z" />)
export const IconShorts = base(<><rect x="6" y="3" width="12" height="18" rx="3" /><path d="M10 9l5 3-5 3z" /></>)
export const IconVideo = base(<><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M10 9l5 3-5 3z" /></>)
export const IconUser = base(<><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></>)
export const IconClose = base(<path d="M6 6l12 12M18 6L6 18" />)
