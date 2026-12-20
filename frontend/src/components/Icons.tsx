import type { ReactNode, SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { filled?: boolean }

/** 24px line icons, 1.75 stroke. `solid` is the filled variant (active nav item, liked heart); the cut-out inside it uses --icon-cut. */
const icon = (outline: ReactNode, solid?: ReactNode) => (p: IconProps) => {
  const { filled, ...rest } = p
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...rest}>
      {filled ? solid ?? outline : outline}
    </svg>
  )
}
const cut = { fill: 'var(--icon-cut, #fff)', stroke: 'none' }

const heart = 'M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10z'
const bubble = 'M20 11.5a7.5 7.5 0 0 1-11 6.63L4.5 19.5l1.3-4.1A7.5 7.5 0 1 1 20 11.5z'
const play = 'M8.5 6.2v11.6a1 1 0 0 0 1.53.85l9.2-5.8a1 1 0 0 0 0-1.7l-9.2-5.8a1 1 0 0 0-1.53.85z'

export const IconHeart = icon(<path d={heart} />, <path d={heart} fill="currentColor" />)
export const IconComment = icon(<path d={bubble} />, <path d={bubble} fill="currentColor" />)
export const IconShare = icon(<><path d="M12 3.75v10.5" /><path d="M8.25 7.5 12 3.75l3.75 3.75" /><path d="M8.75 10.5H7.5a2 2 0 0 0-2 2v5.75a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V12.5a2 2 0 0 0-2-2h-1.25" /></>)
export const IconTrash = icon(<><path d="M4.75 7h14.5" /><path d="M9.5 7V5.5A1.5 1.5 0 0 1 11 4h2a1.5 1.5 0 0 1 1.5 1.5V7" /><path d="m6.5 7 .8 11.2a2 2 0 0 0 2 1.8h5.4a2 2 0 0 0 2-1.8L17.5 7" /><path d="M10.25 11v5M13.75 11v5" /></>)
export const IconSearch = icon(<><circle cx="11" cy="11" r="6.25" /><path d="m19.5 19.5-3.9-3.9" /></>)
export const IconPlay = icon(<path d={play} />, <path d={play} fill="currentColor" stroke="none" />)
export const IconBack = icon(<path d="M14.5 5.5 8 12l6.5 6.5" />)
export const IconClose = icon(<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />)
export const IconPin = icon(<><path d="M12 20.5s-6.25-5.4-6.25-10.6a6.25 6.25 0 0 1 12.5 0c0 5.2-6.25 10.6-6.25 10.6z" /><circle cx="12" cy="9.75" r="2.25" /></>)
export const IconBook = icon(<><path d="M12 6.75C10.4 5.45 8 4.75 4.5 4.75v13c3.5 0 5.9.7 7.5 2 1.6-1.3 4-2 7.5-2v-13c-3.5 0-5.9.7-7.5 2z" /><path d="M12 6.75v13" /></>)
export const IconGrade = icon(<><path d="M2.75 9.5 12 5.25l9.25 4.25L12 13.75z" /><path d="M6.5 11.5v3.9c1.5 1.3 3.4 2.1 5.5 2.1s4-.8 5.5-2.1v-3.9" /></>)

// Navigation: outline at rest, filled when the page is open
export const IconFeed = icon(
  <><path d={bubble} /><path d="M8.75 10.25h6.5M8.75 13.25h4" /></>,
  <><path d={bubble} fill="currentColor" /><path d="M8.75 10.25h6.5M8.75 13.25h4" stroke="var(--icon-cut, #fff)" /></>,
)
export const IconShorts = icon(
  <><rect x="6" y="2.75" width="12" height="18.5" rx="3.5" /><path d="M10.5 9.6v4.8l3.9-2.4z" /></>,
  <><rect x="6" y="2.75" width="12" height="18.5" rx="3.5" fill="currentColor" /><path d="M10.5 9.6v4.8l3.9-2.4z" {...cut} /></>,
)
export const IconVideo = icon(
  <><rect x="2.75" y="5" width="18.5" height="14" rx="3.75" /><path d="M10.25 9.6v4.8l4-2.4z" /></>,
  <><rect x="2.75" y="5" width="18.5" height="14" rx="3.75" fill="currentColor" /><path d="M10.25 9.6v4.8l4-2.4z" {...cut} /></>,
)
export const IconUser = icon(
  <><circle cx="12" cy="8" r="3.75" /><path d="M4.75 20c.9-3.6 3.8-5.5 7.25-5.5s6.35 1.9 7.25 5.5" /></>,
  <><circle cx="12" cy="8" r="3.75" fill="currentColor" /><path d="M4.75 20c.9-3.6 3.8-5.5 7.25-5.5s6.35 1.9 7.25 5.5z" fill="currentColor" /></>,
)

// AI yordamchi: katta yulduzcha va ikkita kichik uchqun
const sparkle = 'M10 4.5l1.6 4.3a2 2 0 0 0 1.2 1.2l4.2 1.6-4.2 1.6a2 2 0 0 0-1.2 1.2L10 18.7l-1.6-4.3a2 2 0 0 0-1.2-1.2L3 11.6l4.2-1.6a2 2 0 0 0 1.2-1.2z'
export const IconSparkles = icon(
  <><path d={sparkle} /><path d="M18.25 3v3.5M16.5 4.75H20M18.5 15.5v3M17 17h3" /></>,
  <><path d={sparkle} fill="currentColor" /><path d="M18.25 3v3.5M16.5 4.75H20M18.5 15.5v3M17 17h3" /></>,
)

// Admin paneli: qalqon
const shield = 'M12 3.25 5 6v5.25c0 4.4 3 8.1 7 9.5 4-1.4 7-5.1 7-9.5V6z'
export const IconShield = icon(
  <><path d={shield} /><path d="m9.25 12 2 2 3.5-3.75" /></>,
  <><path d={shield} fill="currentColor" /><path d="m9.25 12 2 2 3.5-3.75" stroke="var(--icon-cut, #fff)" /></>,
)
export const IconMore = icon(<><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>)
export const IconLink = icon(<><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></>)
export const IconLogin = icon(<><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><path d="M10 17l5-5-5-5" /><path d="M15 12H3" /></>)
export const IconSparkle = icon(<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />)
export const IconPanel = icon(<><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /></>)
