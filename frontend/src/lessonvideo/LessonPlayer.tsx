/* oxlint-disable -- copied from the Data365-Oqish video engine, kept as is */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CheckpointResult, Layout, Lesson, Progress } from './types';
import { beatAt, buildTimeline, captionAt, clockFor, ease, fmtTime, sceneAt, type TScene, type Timeline } from './timeline';
import { SCENES } from './scenes';

export type LessonPlayerProps = {
  lesson: Lesson;
  onCheckpoint?: (r: CheckpointResult) => void;
  onProgress?: (p: Progress) => void;
  theme?: 'dark' | 'light';
  autoPlay?: boolean;
  /** start position in ms (e.g. resume) */
  startMs?: number;
  /** listen to space / arrows / f / c on the window (default true) */
  keyboard?: boolean;
  className?: string;
};

const SPEEDS = [1, 1.25, 1.5, 2];
const SIZE: Record<Layout, [number, number]> = { wide: [1280, 720], tall: [540, 720] };
const TRANSITION_MS = 520;
const AUDIO_WAIT_MS = 2500;

function useTheme(explicit?: 'dark' | 'light'): 'dark' | 'light' {
  const read = () => {
    if (explicit) return explicit;
    const h = typeof document !== 'undefined' ? document.documentElement.getAttribute('data-theme') : null;
    if (h === 'dark' || h === 'light') return h;
    return typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };
  const [t, setT] = useState(read);
  useEffect(() => {
    setT(read());
    if (explicit) return;
    const mo = new MutationObserver(() => setT(read()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const on = () => setT(read());
    mq.addEventListener('change', on);
    return () => { mo.disconnect(); mq.removeEventListener('change', on); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [explicit]);
  return t;
}

export function LessonPlayer({ lesson, onCheckpoint, onProgress, theme, autoPlay = false, startMs = 0, keyboard = true, className }: LessonPlayerProps) {
  const tl: Timeline = useMemo(() => buildTimeline(lesson), [lesson]);
  const th = useTheme(theme);
  const rootRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const [ms, setMsState] = useState(() => Math.min(Math.max(0, startMs), tl.totalMs));
  const msRef = useRef(ms);
  const [playing, setPlaying] = useState(autoPlay);
  const playingRef = useRef(playing);
  const [speed, setSpeed] = useState(1);
  const speedRef = useRef(1);
  const [captions, setCaptions] = useState(true);
  const [answers, setAnswers] = useState<Record<string, CheckpointResult>>({});
  const answersRef = useRef(answers);
  const [gatedAt, setGatedAt] = useState<string | null>(null);
  const [started, setStarted] = useState(autoPlay || startMs > 0);
  const [box, setBox] = useState({ w: 960, h: 540, layout: 'wide' as Layout, scale: 0.75 });
  const [fs, setFs] = useState(false);

  playingRef.current = playing;
  speedRef.current = speed;
  answersRef.current = answers;

  const setMs = useCallback((v: number) => {
    const c = Math.min(Math.max(0, v), tl.totalMs);
    msRef.current = c;
    setMsState(c);
  }, [tl.totalMs]);

  // ---------- layout ----------
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      const isFs = document.fullscreenElement === el;
      const w = el.clientWidth;
      const availH = isFs ? Math.max(200, el.clientHeight - 74) : Infinity;
      const layout: Layout = isFs ? (w / availH < 1 ? 'tall' : 'wide') : w < 720 ? 'tall' : 'wide';
      const [W, H] = SIZE[layout];
      const scale = Math.min(w / W, availH / H);
      setBox({ w, h: isFs ? availH : Math.round(H * scale), layout, scale });
      setFs(isFs);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    document.addEventListener('fullscreenchange', measure);
    return () => { ro.disconnect(); document.removeEventListener('fullscreenchange', measure); };
  }, []);

  // ---------- audio ----------
  const pool = useRef(new Map<string, HTMLAudioElement>());
  const failed = useRef(new Set<string>());
  const current = useRef<{ el: HTMLAudioElement; key: string } | null>(null);
  const waited = useRef(0);
  const getAudio = (url: string) => {
    let a = pool.current.get(url);
    if (!a) {
      a = new Audio();
      a.preload = 'auto';
      (a as any).preservesPitch = true;
      a.src = url;
      a.addEventListener('error', () => failed.current.add(url));
      pool.current.set(url, a);
    }
    return a;
  };
  const stopAudio = () => {
    if (current.current) { current.current.el.pause(); current.current = null; }
    waited.current = 0;
  };
  useEffect(() => () => { stopAudio(); pool.current.forEach((a) => { a.pause(); a.src = ''; }); pool.current.clear(); }, []);

  // preload the next few beats' audio
  useEffect(() => {
    const b = beatAt(tl, ms);
    const i = b ? tl.beats.indexOf(b) : tl.beats.findIndex((x) => x.start > ms);
    if (i < 0) return;
    for (const nb of tl.beats.slice(i, i + 3)) if (nb.beat.audio?.url && !failed.current.has(nb.beat.audio.url)) getAudio(nb.beat.audio.url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tl, Math.floor(ms / 1000)]);

  // ---------- clock ----------
  useEffect(() => {
    if (!playing) { stopAudio(); return; }
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      const prev = msRef.current;
      let next = prev + dt * speedRef.current;
      const b = beatAt(tl, prev);
      const url = b?.beat.audio?.url;
      if (b && url && !failed.current.has(url) && prev < b.start + b.dur) {
        const key = `${url}@${b.start}`;
        const a = getAudio(url);
        a.playbackRate = speedRef.current;
        if (current.current?.key !== key) {
          stopAudio();
          current.current = { el: a, key };
          try { a.currentTime = Math.max(0, (prev - b.start) / 1000); } catch { /* not loaded yet */ }
          a.play().catch(() => failed.current.add(url));
        }
        if (a.ended) {
          // audio finished early: run on the clock
        } else if (!a.paused && a.readyState >= 3) {
          waited.current = 0;
          next = Math.max(prev, Math.min(b.start + b.dur, b.start + a.currentTime * 1000));
        } else if (waited.current < AUDIO_WAIT_MS) {
          waited.current += dt;
          next = prev; // hold the picture until the voice is ready
        }
      } else if (current.current) {
        stopAudio();
      }
      // checkpoint gate
      const si = sceneAt(tl, prev);
      const ts = tl.scenes[si];
      if (ts?.gate !== undefined && !answersRef.current[ts.scene.id] && prev <= ts.gate && next >= ts.gate) {
        next = ts.gate;
        setMs(next);
        setPlaying(false);
        setGatedAt(ts.scene.id);
        return;
      }
      if (next >= tl.totalMs) {
        setMs(tl.totalMs);
        setPlaying(false);
        return;
      }
      setMs(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, tl]);

  // ---------- progress ----------
  const lastEmit = useRef({ t: 0, scene: -1, done: false });
  const si = sceneAt(tl, ms);
  useEffect(() => {
    if (!onProgress || si < 0) return;
    const now = performance.now();
    const done = ms >= tl.totalMs - 1;
    if (si !== lastEmit.current.scene || done !== lastEmit.current.done || now - lastEmit.current.t > 500) {
      lastEmit.current = { t: now, scene: si, done };
      onProgress({ ms, totalMs: tl.totalMs, sceneIndex: si, sceneId: tl.scenes[si].scene.id, fraction: tl.totalMs ? ms / tl.totalMs : 0, done });
    }
  }, [ms, si, tl, onProgress]);

  // ---------- actions ----------
  const play = useCallback(() => {
    setStarted(true);
    if (msRef.current >= tl.totalMs - 1) setMs(0);
    const ts = tl.scenes[sceneAt(tl, msRef.current)];
    if (ts?.gate !== undefined && !answersRef.current[ts.scene.id] && Math.abs(msRef.current - ts.gate) < 1) {
      setGatedAt(ts.scene.id);
      return; // waiting for the answer
    }
    setPlaying(true);
  }, [tl, setMs]);
  const pause = useCallback(() => setPlaying(false), []);
  const toggle = useCallback(() => (playingRef.current ? pause() : play()), [play, pause]);
  const seek = useCallback((v: number) => {
    stopAudio();
    setGatedAt(null);
    setStarted(true);
    setMs(v);
  }, [setMs]);
  const skipScene = useCallback(() => {
    const i = sceneAt(tl, msRef.current);
    const next = tl.scenes[i + 1];
    seek(next ? next.start : tl.totalMs);
  }, [tl, seek]);
  const toggleFs = useCallback(() => {
    const el = rootRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else el.requestFullscreen?.().catch(() => {});
  }, []);
  const answer = useCallback((sceneId: string, given: string) => {
    const ts = tl.scenes.find((s) => s.scene.id === sceneId);
    if (!ts) return;
    const d = ts.scene.data ?? {};
    const correct = checkAnswer(d.answer, given, d.tolerance);
    const r: CheckpointResult = { sceneId, given, correct };
    setAnswers((a) => ({ ...a, [sceneId]: r }));
    answersRef.current = { ...answersRef.current, [sceneId]: r };
    onCheckpoint?.(r);
    setGatedAt(null);
    if (ts.gate !== undefined && msRef.current < ts.gate) setMs(ts.gate);
    setPlaying(true);
  }, [tl, onCheckpoint, setMs]);

  // ---------- keyboard ----------
  useEffect(() => {
    if (!keyboard) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ' || e.key === 'k') { e.preventDefault(); toggle(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); seek(msRef.current - 5000); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); seek(msRef.current + 5000); }
      else if (e.key === 'f') { e.preventDefault(); toggleFs(); }
      else if (e.key === 'c') { e.preventDefault(); setCaptions((c) => !c); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [keyboard, toggle, seek, toggleFs]);

  // ---------- render ----------
  const [W, H] = SIZE[box.layout];
  const ts = tl.scenes[si];
  const prevTs = si > 0 ? tl.scenes[si - 1] : null;
  const local = ts ? ms - ts.start : 0;
  const enter = si === 0 ? 1 : ease(local / TRANSITION_MS);
  const cap = captionAt(tl, ms);
  const canvasLeft = Math.max(0, (box.w - W * box.scale) / 2);
  const canvasTop = Math.max(0, (box.h - H * box.scale) / 2);

  const renderScene = (s: TScene, at: number, style: React.CSSProperties, key: string) => {
    const Comp = SCENES[s.scene.kind];
    if (!Comp) return null;
    const answered = answers[s.scene.id];
    const explainOpen = !!answered || (s.gate !== undefined && at > s.gate + 1);
    const clock = clockFor(s, at, explainOpen);
    return (
      <div className="lp-scene" style={style} key={key}>
        {s.scene.kind !== 'title' && <div className="lp-chip"><i />{s.title}</div>}
        <Comp
          data={s.scene.data ?? {}}
          clock={clock}
          layout={box.layout}
          scene={s.scene}
          checkpoint={s.scene.kind === 'checkpoint' ? { answered, gated: gatedAt === s.scene.id, onAnswer: (g: string) => answer(s.scene.id, g) } : undefined}
        />
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      className={`lp${className ? ' ' + className : ''}`}
      data-theme={th}
      data-layout={box.layout}
      tabIndex={-1}
      aria-label={lesson.title}
    >
      <div
        className="lp-stagewrap"
        ref={wrapRef}
        style={{ height: box.h }}
        onClick={(e) => { if (!(e.target as HTMLElement).closest('[data-interactive], .lp-bigplay')) toggle(); }}
      >
        <div className="lp-canvas" style={{ width: W, height: H, transform: `translate(${canvasLeft}px, ${canvasTop}px) scale(${box.scale})` }}>
          {prevTs && enter < 1 && renderScene(prevTs, prevTs.end - 1, { opacity: 1 - enter, transform: `translateY(${-24 * enter}px)` }, 'prev-' + prevTs.scene.id)}
          {/* before the first play, show the opening scene fully built (a poster) instead of an empty stage */}
          {ts && renderScene(ts, !started && si === 0 ? ts.end - 1 : ms, { opacity: enter, transform: `translateY(${24 * (1 - enter)}px)` }, 'cur-' + ts.scene.id)}
        </div>
        {!started && !playing && (
          <button className="lp-bigplay" onClick={play} aria-label="Play">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>
          </button>
        )}
        {captions && cap && started && box.layout === 'wide' && <div className="lp-sub">{cap.beat.say}</div>}
      </div>
      {captions && box.layout === 'tall' && <div className="lp-substrip">{started && cap ? cap.beat.say : ''}</div>}
      <Controls
        tl={tl}
        ms={ms}
        playing={playing}
        speed={speed}
        captions={captions}
        fs={fs}
        sceneTitle={ts?.title ?? ''}
        onToggle={toggle}
        onSeek={seek}
        onSpeed={() => setSpeed((s) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length])}
        onCaptions={() => setCaptions((c) => !c)}
        onSkip={skipScene}
        onFs={toggleFs}
      />
    </div>
  );
}

export function checkAnswer(answer: unknown, given: string, tolerance?: number): boolean {
  const g = String(given ?? '').trim();
  if (typeof answer === 'number') {
    const v = Number(g.replace(',', '.').replace(/−/g, '-').replace(/\s+/g, ''));
    return Number.isFinite(v) && Math.abs(v - answer) <= (tolerance ?? 0.01) + 1e-9;
  }
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').replace(/[’`]/g, "'").trim();
  const a = String(answer ?? '');
  if (norm(a) === norm(g)) return true;
  const an = Number(a.replace(',', '.')), gn = Number(g.replace(',', '.').replace(/−/g, '-'));
  return Number.isFinite(an) && Number.isFinite(gn) && a.trim() !== '' && Math.abs(an - gn) <= (tolerance ?? 0.01) + 1e-9;
}

// ---------- controls ----------
function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d={d} /></svg>;
}
const I = {
  play: 'M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z',
  pause: 'M7 5h3.2v14H7zM13.8 5H17v14h-3.2z',
  back: 'M12 5V2L7 6l5 4V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8Z',
  fwd: 'M12 5V2l5 4-5 4V7a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8Z',
  fs: 'M4 9V4h5v2H6v3H4Zm10-5h6v5h-2V6h-4V4ZM4 15h2v3h3v2H4v-5Zm14 0h2v5h-6v-2h4v-3Z',
  fsx: 'M7 4h2v5H4V7h3V4Zm8 0h2v3h3v2h-5V4ZM4 15h5v5H7v-3H4v-2Zm11 0h5v2h-3v3h-2v-5Z',
  cc: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm0 2v10h16V7H4Zm2 3.5A1.5 1.5 0 0 1 7.5 9H10v1.5H7.5v3H10V15H7.5A1.5 1.5 0 0 1 6 13.5v-3Zm7 0A1.5 1.5 0 0 1 14.5 9H17v1.5h-2.5v3H17V15h-2.5a1.5 1.5 0 0 1-1.5-1.5v-3Z',
};

type CtlProps = {
  tl: Timeline; ms: number; playing: boolean; speed: number; captions: boolean; fs: boolean; sceneTitle: string;
  onToggle: () => void; onSeek: (ms: number) => void; onSpeed: () => void; onCaptions: () => void; onSkip: () => void; onFs: () => void;
};

function Controls(p: CtlProps) {
  return (
    <div className="lp-ctl">
      <SeekBar tl={p.tl} ms={p.ms} onSeek={p.onSeek} />
      <div className="lp-row">
        <button className="lp-btn" onClick={p.onToggle} aria-label={p.playing ? 'Pause' : 'Play'} title={p.playing ? 'Pause (space)' : 'Play (space)'}>
          <Icon d={p.playing ? I.pause : I.play} />
        </button>
        <button className="lp-btn lp-hide-tall" onClick={() => p.onSeek(p.ms - 5000)} aria-label="Back 5 seconds" title="−5 s (←)"><Icon d={I.back} /></button>
        <button className="lp-btn lp-hide-tall" onClick={() => p.onSeek(p.ms + 5000)} aria-label="Forward 5 seconds" title="+5 s (→)"><Icon d={I.fwd} /></button>
        <span className="lp-time">{fmtTime(p.ms)} / {fmtTime(p.tl.totalMs)}</span>
        <span className="lp-chap lp-hide-tall">{p.sceneTitle}</span>
        <span className="lp-sp" />
        <button className="lp-btn lp-know" onClick={p.onSkip} title="Bu qismni o‘tkazish">Bilaman</button>
        <button className="lp-btn" onClick={p.onSpeed} aria-label="Tezlik" title="Tezlik">{p.speed}×</button>
        <button className="lp-btn" onClick={p.onCaptions} aria-pressed={p.captions} aria-label="Subtitr" title="Subtitr (c)"><Icon d={I.cc} /></button>
        <button className="lp-btn" onClick={p.onFs} aria-label="To‘liq ekran" title="To‘liq ekran (f)"><Icon d={p.fs ? I.fsx : I.fs} /></button>
      </div>
    </div>
  );
}

function SeekBar({ tl, ms, onSeek }: { tl: Timeline; ms: number; onSeek: (ms: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [drag, setDrag] = useState(false);
  const total = Math.max(1, tl.totalMs);
  const at = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * total;
  };
  const GAP = 0.25; // % gap between chapters
  const hoverScene = hover !== null ? tl.scenes[sceneAt(tl, hover)] : null;
  return (
    <div
      ref={ref}
      className={`lp-seek${drag ? ' drag' : ''}`}
      role="slider"
      aria-valuemin={0}
      aria-valuemax={Math.round(total / 1000)}
      aria-valuenow={Math.round(ms / 1000)}
      aria-label="Seek"
      onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); setDrag(true); onSeek(at(e.clientX)); }}
      onPointerMove={(e) => { setHover(at(e.clientX)); if (drag) onSeek(at(e.clientX)); }}
      onPointerUp={() => setDrag(false)}
      onPointerLeave={() => setHover(null)}
    >
      {tl.scenes.map((s, i) => {
        const left = (s.start / total) * 100;
        const width = ((s.end - s.start) / total) * 100 - (i < tl.scenes.length - 1 ? GAP : 0);
        const fill = Math.min(1, Math.max(0, (ms - s.start) / (s.end - s.start)));
        return (
          <div key={s.scene.id + i} className="lp-seg" style={{ left: `${left}%`, width: `${Math.max(0.1, width)}%` }}>
            <b style={{ width: `${fill * 100}%` }} />
          </div>
        );
      })}
      <div className="lp-knob" style={{ left: `${(ms / total) * 100}%` }} />
      {hover !== null && hoverScene && (
        <div className="lp-tip" style={{ left: `${Math.min(92, Math.max(8, (hover / total) * 100))}%` }}>
          {fmtTime(hover)} · {hoverScene.title}
        </div>
      )}
    </div>
  );
}
