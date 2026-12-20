export const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase()

export const fmtCount = (n: number) => {
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace('.0', '').replace('.', ',') + ' mln'
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace('.0', '').replace('.', ',') + ' ming'
  return String(n)
}

export const timeAgo = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 6e4))
  if (m < 1) return 'hozir'
  if (m < 60) return `${m} daq oldin`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} soat oldin`
  const d = Math.round(h / 24)
  if (d < 7) return `${d} kun oldin`
  // Bir haftadan eski sanalar — aniq sana ("340 kun oldin" o'rniga)
  const dt = new Date(iso)
  const mon = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'][dt.getMonth()]
  return `${dt.getDate()}-${mon}` + (dt.getFullYear() !== new Date().getFullYear() ? ` ${dt.getFullYear()}` : '')
}

export const fmtDuration = (sec: number) => {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60)
  const mm = h ? String(m).padStart(2, '0') : String(m)
  return (h ? h + ':' : '') + mm + ':' + String(s).padStart(2, '0')
}

export const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Nimadir xato ketdi')

export const SUBJECTS = ['Matematika', 'Fizika', 'Ona tili va adabiyot', 'Ingliz tili', 'Metodika', 'Sinf rahbarligi']
