import type { Beat, Lesson, Scene, StepClock } from './types';
import { resolveShow, stepIds } from './steps';

export const BEAT_GAP_MS = 450;
export const SCENE_TAIL_MS = 900;
export const APPEAR_MS = 700;

/** Estimated speaking time of a sentence when no audio exists yet (measured on Edge en-GB-RyanNeural / en-US-AriaNeural). */
export function estimateMs(text: string): number {
  const t = (text ?? '').trim();
  if (!t) return 1500;
  const numbers = t.match(/\d+(?:[.,]\d+)?/g)?.length ?? 0;
  return Math.max(1500, Math.round(t.length * 72 + numbers * 1000 + 200));
}

export type TBeat = {
  sceneIndex: number;
  /** index inside scene.beats, or inside checkpoint explain when `explain` */
  beatIndex: number;
  explain: boolean;
  beat: Beat;
  start: number;
  /** speaking duration (audio.ms or the estimate) */
  dur: number;
  /** start + dur + gap: where the next beat starts */
  end: number;
  step: number;
};

export type TScene = {
  index: number;
  scene: Scene;
  title: string;
  start: number;
  end: number;
  ids: string[];
  beats: TBeat[];
  /** checkpoint: the lesson time where playback stops until he answers */
  gate?: number;
};

export type Timeline = { scenes: TScene[]; beats: TBeat[]; totalMs: number };

export const KIND_NAMES: Record<string, string> = {
  title: 'Kirish', bullets: 'Asosiy fikrlar', definition: 'Ta’rif', equation_steps: 'Formula',
  table_fill: 'Table', matrix: 'Matrix', graph: 'Graph', lp_region: 'Feasible region', prob_tree: 'Tree diagram',
  counting: 'Counting', worked_example: 'Worked example', checkpoint: 'Navbat sizda', summary: 'Xulosa',
};

export function beatMs(b: Beat): number {
  const a = b.audio?.ms;
  return typeof a === 'number' && a > 0 ? a : estimateMs(b.say);
}

export function buildTimeline(lesson: Lesson): Timeline {
  const scenes: TScene[] = [];
  const all: TBeat[] = [];
  let t = 0;
  lesson.scenes.forEach((scene, si) => {
    const ids = stepIds(scene);
    const start = t;
    const beats: TBeat[] = [];
    const push = (beat: Beat, bi: number, explain: boolean) => {
      const dur = beatMs(beat);
      const tb: TBeat = { sceneIndex: si, beatIndex: bi, explain, beat, start: t, dur, end: t + dur + BEAT_GAP_MS, step: resolveShow(ids, beat.show) };
      t = tb.end;
      beats.push(tb);
      all.push(tb);
    };
    (scene.beats ?? []).forEach((b, i) => push(b, i, false));
    let gate: number | undefined;
    if (scene.kind === 'checkpoint') {
      gate = t;
      ((scene.data?.explain ?? []) as Beat[]).forEach((b, i) => push(b, i, true));
    }
    if (beats.length === 0) t += 2000; // an empty scene still shows for a moment
    t += SCENE_TAIL_MS;
    scenes.push({ index: si, scene, title: scene.data?.title || KIND_NAMES[scene.kind] || scene.kind, start, end: t, ids, beats, gate });
  });
  return { scenes, beats: all, totalMs: t };
}

/** The scene that is on screen at lesson time ms. */
export function sceneAt(tl: Timeline, ms: number): number {
  if (!tl.scenes.length) return -1;
  let lo = 0, hi = tl.scenes.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (tl.scenes[mid].start <= ms) lo = mid; else hi = mid - 1;
  }
  return lo;
}

/** The beat being spoken (or breathed after) at ms; null before the first or between scenes' tails. */
export function beatAt(tl: Timeline, ms: number): TBeat | null {
  let lo = 0, hi = tl.beats.length - 1, found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (tl.beats[mid].start <= ms) { found = mid; lo = mid + 1; } else hi = mid - 1;
  }
  if (found < 0) return null;
  const b = tl.beats[found];
  return ms < b.end ? b : null;
}

/** The beat whose subtitle should show: the current one, held through the scene tail. */
export function captionAt(tl: Timeline, ms: number): TBeat | null {
  const b = beatAt(tl, ms);
  if (b) return b;
  const s = tl.scenes[sceneAt(tl, ms)];
  if (!s) return null;
  const last = [...s.beats].reverse().find((x) => x.start <= ms);
  return last && ms < last.end + 400 ? last : null;
}

export const ease = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * The step clock of a scene at lesson time ms. `explainOpen` = false hides checkpoint explain beats
 * (before he answers they have not played, even if the playhead were past the gate).
 */
export function clockFor(ts: TScene, ms: number, explainOpen = true): StepClock {
  const n = ts.ids.length;
  // start[k]: earliest beat start that reveals k or a later step (steps are cumulative)
  const start: number[] = new Array(n).fill(Infinity);
  const spanBeat: (TBeat | null)[] = new Array(n).fill(null);
  for (const b of ts.beats) {
    if (b.step < 0) continue;
    if (b.explain && !explainOpen) continue;
    for (let k = 0; k <= b.step; k++) if (b.start < start[k]) start[k] = b.start;
    if (!spanBeat[b.step]) spanBeat[b.step] = b;
  }
  let cur = -1;
  for (let k = 0; k < n; k++) if (start[k] <= ms) cur = k;
  return {
    cur,
    local: ms - ts.start,
    has: (k) => k >= 0 && k < n && start[k] <= ms,
    at: (k, durMs = APPEAR_MS) => (k < 0 || k >= n || start[k] > ms ? 0 : ease((ms - start[k]) / durMs)),
    span: (k) => {
      if (k < 0 || k >= n || start[k] > ms) return 0;
      const b = spanBeat[k];
      const from = b ? b.start : start[k];
      const dur = b ? b.dur : APPEAR_MS;
      return clamp01((ms - from) / Math.max(1, dur));
    },
    dur: (k) => (k >= 0 && k < n && spanBeat[k] ? spanBeat[k]!.dur : APPEAR_MS),
    idx: (show) => resolveShow(ts.ids, show),
  };
}

export function fmtTime(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
