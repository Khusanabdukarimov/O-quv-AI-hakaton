/**
 * WHERE THE RECORDS COME FROM. In a real project `load()` asks the project's own server:
 *
 *   export const load = async (): Promise<Loaded> => {
 *     const r = await fetch('/api/records');
 *     if (!r.ok) throw new Error(`${r.status}`);
 *     return r.json();                          // { data: { lead: [...], task: [...] }, updatedAt: '2026-12-10T12:30:00Z' }
 *   };
 *
 * Keys and tokens stay on that server. A record has `id`, the fields named in config.ts and `url`, its card in the CRM.
 * Below: invented records, the same on every start, dated back from today.
 */
import type { Loaded, Row } from '../lib/types.ts';

const DAY = 86_400_000, HOUR = 3_600_000;

/** A small repeatable random: the same seed gives the same company. */
function seeded(seed: number) {
  const next = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { next, pick: <T>(xs: readonly (readonly [T, number])[]): T => { let x = next() * xs.reduce((a, [, w]) => a + w, 0); for (const [v, w] of xs) if ((x -= w) < 0) return v; return xs[0][0]; }, long: (mean: number) => -Math.log(1 - next() * 0.98) * mean };
}

const PEOPLE = [['Testbek Namunayev', 28], ['Demobek Sinovov', 24], ['Namunaxon Testova', 20], ['Misolxon Demoyeva', 14], ['Sinovbek Misolov', 9], ['Taxminxon Namunova', 5]] as const;
const SOURCES = [["Kiruvchi qo'ng'iroq", 34], ['Meta reklama', 30], ['Instagram Direct', 17], ['Veb-sayt', 11], ['Tavsiya', 8]] as const;
const REASONS = [['Narxi qimmat', 30], ['Boshqa joydan oldi', 22], ['Fikridan qaytdi', 18], ["Raqam noto'g'ri", 16], ['Byudjeti yetmadi', 14]] as const;
const PATH = [['new', 14], ['noanswer', 40], ['recall', 60], ['thinking', 95], ['meeting', 50]] as const;
const FOR_WHOM = [["O'zi uchun", 46], ['Farzandi uchun', 24], ["Turmush o'rtog'i uchun", 14], ['Ota-onasi uchun', 10], ['Qarindoshi uchun', 6]] as const;
/** Invented campaigns: [name, platform, spend per day in so'm, how many leads it brings]. */
const CAMPAIGNS = [
  ['Qishki aksiya', 'Instagram', 420_000, 34], ['Yangi yil chegirmasi', 'Instagram', 360_000, 26], ['Bepul konsultatsiya', 'Facebook', 240_000, 18],
  ['Video - Reels', 'Instagram', 180_000, 12], ['Retarget - sayt', 'Facebook', 120_000, 10],
] as const;
const TASKS = [["Qayta qo'ng'iroq qilish", 5], ['Taklif yuborish', 3], ['Uchrashuvni tasdiqlash', 2], ["To'lovni eslatish", 2]] as const;

export function sample(now = Date.now()): Loaded {
  const r = seeded(365), iso = (t: number) => new Date(t).toISOString();
  const lead: Row[] = [], stay: Row[] = [], task: Row[] = [], ad: Row[] = [];
  const campaignOf = () => r.pick(CAMPAIGNS.map(c => [c, c[3]] as const));
  for (let i = 0; i < 1150; i++) {
    const id = String(1001 + i), made = now - (1 - i / 1150) * 105 * DAY - r.next() * 5 * HOUR;
    const owner = r.pick(PEOPLE), source = r.pick(SOURCES), phone = `90 123 ${String(45 + (i % 50)).padStart(2, '0')}-${String((i * 37) % 100).padStart(2, '0')}`;
    let stage: string | null = null, at = made;
    for (const [s, mean] of PATH) {
      if (s !== 'new' && r.next() < 0.28) continue;                                        // not every lead stands in every stage
      const hours = r.long(mean), end = at + hours * HOUR, still = end > now;
      stay.push({ id: `${id}-${s}`, ref: id, phone, stage: s, source, owner, entered: iso(at), hours: still ? (now - at) / HOUR : hours, now: still });
      if (still) { stage = s; break; }
      at = end;
      if (r.next() < 0.2) { stage = 'lost'; break; }
    }
    stage ??= r.next() < 0.45 ? 'won' : 'lost';
    const c = source === 'Meta reklama' || source === 'Instagram Direct' ? campaignOf() : null;
    const asked = r.next();                                                             // not every lead has the answers filled in
    lead.push({
      id, name: `Testbek ${id}`, phone, stage, source, owner, created: iso(made), good: stage === 'won' || stage === 'meeting' || stage === 'thinking' || r.next() < 0.22,
      cycle: stage === 'won' ? (at - made) / HOUR : null, reason: stage === 'lost' ? r.pick(REASONS) : null,
      campaign: c?.[0] ?? null, platform: c?.[1] ?? null,
      returning: asked < 0.12 ? null : r.next() < 0.27 ? 'ha' : 'yoq', forWhom: asked < 0.2 ? null : r.pick(FOR_WHOM),
      // asked only of leads that had a meeting booked; a few were never filled in
      came: !['meeting', 'won', 'lost'].includes(stage) || (stage === 'lost' && r.next() < 0.6) ? null : r.next() < 0.07 ? '' : stage === 'won' || r.next() < 0.58 ? 'ha' : 'yoq',
    });
    if (stage !== 'won' && stage !== 'lost' && r.next() < 0.62) {
      const due = now + (r.next() * 4 - 2.6) * DAY, late = due < now;
      if (late || new Date(due).toDateString() === new Date(now).toDateString()) task.push({ id: String(7000 + i), title: r.pick(TASKS), deadline: iso(due), owner, phone, source, late });
    }
  }
  for (let d = 105; d >= 0; d--) {
    const day = new Date(now - d * DAY).toISOString().slice(0, 10);
    for (const [i, [campaign, platform, perDay]] of CAMPAIGNS.entries()) {
      if (r.next() < 0.08) continue;                                                    // a paused day
      const spend = Math.round((perDay * (0.6 + r.next() * 0.8)) / 1000) * 1000, impressions = Math.round(spend / (40 + r.next() * 30));
      ad.push({ id: `${day}-${i}`, campaign, platform, day, spend, impressions, clicks: Math.round(impressions * (0.008 + r.next() * 0.012)) });
    }
  }
  return { data: { lead, stay, task, ad }, updatedAt: iso(now) };
}

export const load = async (): Promise<Loaded> => sample();
