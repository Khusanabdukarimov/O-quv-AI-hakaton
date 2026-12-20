export const initials = (name: string) =>
  name.split(' ').filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

export const count = (n: number) =>
  n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '').replace('.', ',') + ' ming' : String(n);

export const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return 'hozir';
  if (m < 60) return `${m} daq`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} soat`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d} kun`;
  // Bir haftadan eski — aniq sana
  const dt = new Date(iso);
  const mon = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'][dt.getMonth()];
  return `${dt.getDate()}-${mon}` + (dt.getFullYear() !== new Date().getFullYear() ? ` ${dt.getFullYear()}` : '');
};

export const duration = (sec: number) => {
  const s = Math.floor(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const x = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
};

/** "linear-gradient(135deg,#F59E0B,#EF4444)" -> ["#F59E0B", "#EF4444"] */
export const gradientColors = (css: string | undefined, fallback = ['#3E63DD', '#1E2F6B']): [string, string] => {
  const m = (css || '').match(/#[0-9a-fA-F]{3,8}/g);
  if (!m || m.length === 0) return [fallback[0], fallback[1]];
  return [m[0], m[1] ?? m[0]];
};
