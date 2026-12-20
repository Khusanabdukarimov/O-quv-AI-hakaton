/** Every number, date and time on the screen is written here, one way everywhere: 12 480 · 20,56% · 5,5 soat · 10.12.2026 */
export type Tr = (s: string) => string;

/** For absent values. Zero is a real zero; no data and no base are a dash. */
export const EMPTY = '—';

const num = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
export const fmtNum = (n: number | null | undefined) => (n == null || Number.isNaN(n) ? EMPTY : num.format(n));
export const fmtPct = (share: number | null | undefined, digits = 2) =>
  share == null || Number.isNaN(share) ? EMPTY : `${(share * 100).toFixed(digits).replace('.', ',')}%`;

/** A long amount, short: «1,3 mlrd so'm». For cards; tables and lists write the whole amount. */
export function fmtMoney(n: number | null | undefined, currency: string, tr: Tr) {
  if (n == null || Number.isNaN(n)) return EMPTY;
  const abs = Math.abs(n), short = (v: number) => num.format(Math.round(v * 10) / 10);
  if (abs >= 1e9) return `${short(n / 1e9)} ${tr('mlrd')} ${tr(currency)}`;
  if (abs >= 1e6) return `${short(n / 1e6)} ${tr('mln')} ${tr(currency)}`;
  return `${num.format(Math.round(n))} ${tr(currency)}`;
}

/** Hours as «12 daq», «5,5 soat», «3 kun 4 soat», «12 kun». */
export function fmtHours(h: number | null | undefined, tr: Tr): string {
  if (h == null || Number.isNaN(h)) return EMPTY;
  const mins = Math.round(h * 60);
  if (mins < 1) return `< 1 ${tr('daq')}`;
  if (mins < 60) return `${mins} ${tr('daq')}`;
  if (h < 10) return `${String(Math.round(h * 10) / 10).replace('.', ',')} ${tr('soat')}`;
  const whole = Math.round(h);
  if (whole < 24) return `${whole} ${tr('soat')}`;
  const d = Math.floor(whole / 24), rest = whole % 24;
  return rest && d < 10 ? `${d} ${tr('kun')} ${rest} ${tr('soat')}` : `${fmtNum(Math.round(whole / 24))} ${tr('kun')}`;
}

// ── dates: ISO text in, the company's own time zone out ──
let dayFmt: Intl.DateTimeFormat, timeFmt: Intl.DateTimeFormat;
/** Days already worked out: a page asks for the same moments thousands of times. */
const days = new Map<string, string>();
export function setTimeZone(timeZone: string) {
  dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
  timeFmt = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hour12: false });
  days.clear();
}
setTimeZone('Asia/Tashkent');
const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);
/** «2026-12-10» of a moment, in the company's time zone. */
export function dayOf(v: string | Date | null | undefined): string {
  if (!v) return '';
  if (v instanceof Date) return dayFmt.format(v);
  if (isDay(v)) return v;
  let day = days.get(v);
  if (day === undefined) { const d = new Date(v); days.set(v, (day = Number.isNaN(d.getTime()) ? '' : dayFmt.format(d))); }
  return day;
}
export const timeOf = (v: string | Date) => timeFmt.format(new Date(v));
/** «2026-12-10» → «10.12.2026». */
export const dmy = (day: string) => day.split('-').reverse().join('.');
export const dm = (day: string) => `${day.slice(8, 10)}.${day.slice(5, 7)}`;
/** A moment for a list: the time is dropped when the source has only a date. */
export const fmtWhen = (v: string | null | undefined) => (!v ? EMPTY : isDay(v) ? dmy(v) : `${dmy(dayOf(v))} ${timeOf(v)}`);

export const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10);
export const today = () => dayOf(new Date());
export const startOfMonth = () => `${today().slice(0, 8)}01`;
export const mondayOf = (day: string) => addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));
