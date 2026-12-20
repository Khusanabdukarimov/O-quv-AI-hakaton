import { createAudioPlayer } from 'expo-audio';
import { Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { aiVideo, Beat, Lesson, LessonResult, Scene, ttsSource } from '@/api/ai';
import { aiStyles as A, Field, GlassCard, GradePicker, SourceBadge, SubjectPicker } from '@/components/ai-ui';
import { Button, Icon, PressableScale, tap } from '@/components/ui';
import { C, SUBJECTS } from '@/theme';

export default function AiVideoScreen() {
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [grade, setGrade] = useState('6');
  const [topic, setTopic] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [res, setRes] = useState<LessonResult | null>(null);

  const go = async () => {
    if (!topic.trim()) { setErr('Mavzuni yozing'); return; }
    tap(); setBusy(true); setErr(''); setRes(null);
    try {
      setRes(await aiVideo({ subject, grade: Number(grade), topic: topic.trim() }));
    } catch (e: any) {
      setErr(e?.message ?? 'Xato');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'AI video dars' }} />
      {res ? (
        <>
          <SourceBadge source={res.source} />
          <Player key={res.lesson.id + res.source} lesson={res.lesson} />
          <Button title="Yangi dars" icon="refresh-cw" kind="secondary" onPress={() => setRes(null)} />
        </>
      ) : (
        <GlassCard style={{ gap: 14 }}>
          <SubjectPicker items={SUBJECTS} value={subject} onChange={setSubject} />
          <GradePicker value={grade} onChange={setGrade} />
          <Field label="Mavzu" value={topic} onChangeText={setTopic} placeholder="Masalan: Kasrlarni qo'shish" returnKeyType="done" onSubmitEditing={go} />
          <Button title={busy ? 'Dars tayyorlanmoqda…' : 'Video dars yaratish'} icon="film" kind="accent" onPress={go} disabled={busy} />
          {err ? <Text style={{ color: C.danger, fontSize: 14 }}>{err}</Text> : null}
        </GlassCard>
      )}
    </ScrollView>
  );
}

// ---------------- Pleyer ----------------

type Phase = 'beats' | 'gate' | 'explain' | 'done';

/** Ovozsiz holatda subtitr qancha turadi (so'zlar soniga qarab). */
const readMs = (say: string) => Math.max(1800, say.split(/\s+/).length * 420 + 600);

function Player({ lesson }: { lesson: Lesson }) {
  const [si, setSi] = useState(0);
  const [bi, setBi] = useState(0);
  const [phase, setPhase] = useState<Phase>('beats');
  const [playing, setPlaying] = useState(true);
  const [given, setGiven] = useState<string | null>(null);
  const [voice, setVoice] = useState(true);
  const scene = lesson.scenes[si];
  const cp = scene?.kind === 'checkpoint' ? scene.data : null;
  const beats: Beat[] = phase === 'explain' ? (cp?.explain ?? []) : (scene?.beats ?? []);
  const beat = phase === 'beats' || phase === 'explain' ? beats[bi] : undefined;

  // Qaysi qadamlar ochilgan: shu sahnadagi hozirgi beatgacha bo'lgan "show" qiymatlari.
  const shown = new Set<string | number>();
  (scene?.beats ?? []).slice(0, phase === 'beats' ? bi + 1 : undefined).forEach((b) => b.show !== undefined && shown.add(b.show));
  if (phase === 'explain' || (phase === 'done' && cp)) shown.add('answer');
  const maxShown = Math.max(-1, ...[...shown].filter((x): x is number => typeof x === 'number'));

  const advance = () => {
    if (phase === 'beats' || phase === 'explain') {
      if (bi + 1 < beats.length) { setBi(bi + 1); return; }
      if (phase === 'beats' && cp) { setPhase('gate'); return; }
    }
    if (si + 1 < lesson.scenes.length) { setSi(si + 1); setBi(0); setPhase('beats'); setGiven(null); return; }
    setPhase('done');
  };
  const advanceRef = useRef(advance);
  advanceRef.current = advance;

  // Har bir beat: ovoz (bo'lsa) yoki vaqt bo'yicha keyingisiga o'tish.
  useEffect(() => {
    if (!beat || !playing) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let player: ReturnType<typeof createAudioPlayer> | null = null;
    const next = () => { if (!cancelled) { cancelled = true; advanceRef.current(); } };
    const fallback = () => { timer = setTimeout(next, readMs(beat.say)); };

    (async () => {
      const src = voice ? await ttsSource(beat.say).catch(() => null) : null;
      if (cancelled) return;
      if (!src) { fallback(); return; }
      try {
        player = createAudioPlayer(src);
        player.addListener('playbackStatusUpdate', (st) => { if (st.didJustFinish) next(); });
        player.play();
        // Ovoz kelmasa ham dars to'xtab qolmasin.
        timer = setTimeout(next, readMs(beat.say) + 6000);
      } catch {
        fallback();
      }
    })();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      try { player?.remove(); } catch {}
    };
  }, [si, bi, phase, playing, voice]); // eslint-disable-line react-hooks/exhaustive-deps

  const answer = (o: string) => {
    if (phase !== 'gate') return;
    tap(); setGiven(o); setBi(0); setPhase(cp?.explain?.length ? 'explain' : 'beats');
    if (!cp?.explain?.length) advanceRef.current();
  };
  const restart = () => { setSi(0); setBi(0); setPhase('beats'); setGiven(null); setPlaying(true); };
  const skip = () => {
    if (phase === 'gate' || phase === 'done') return;
    if (phase === 'beats' && cp) { setBi(0); setPhase('gate'); return; }
    if (si + 1 < lesson.scenes.length) { setSi(si + 1); setBi(0); setPhase('beats'); setGiven(null); return; }
    setPhase('done');
  };

  const progress = (si + (phase === 'done' ? 1 : 0)) / lesson.scenes.length;
  const subtitle = phase === 'gate' ? 'Javobni tanlang' : phase === 'done' ? 'Dars tugadi' : beat?.say ?? '';

  return (
    <View style={s.player}>
      <View style={s.stage}>
        <View style={s.sceneCount}><Text style={s.sceneCountText}>{Math.min(si + 1, lesson.scenes.length)} / {lesson.scenes.length}</Text></View>
        {scene ? (
          <Animated.View key={scene.id} entering={FadeIn.duration(300)} style={{ gap: 12 }}>
            <SceneView scene={scene} maxShown={maxShown} shown={shown} gate={phase === 'gate'} given={given} onAnswer={answer} />
          </Animated.View>
        ) : null}
      </View>
      <View style={s.subBar}>
        <Animated.Text key={`${si}-${bi}-${phase}`} entering={FadeInDown.duration(220)} style={s.subText}>{subtitle}</Animated.Text>
      </View>
      <View style={s.track}><View style={[s.trackFill, { width: `${Math.round(progress * 100)}%` }]} /></View>
      <View style={s.controls}>
        <Ctl icon="rotate-ccw" label="Boshidan" onPress={restart} />
        <PressableScale onPress={() => (phase === 'done' ? restart() : setPlaying((p) => !p))} style={s.playBtn} accessibilityLabel={playing ? 'Pauza' : 'Davom'}>
          <Icon name={phase === 'done' ? 'rotate-ccw' : playing ? 'pause' : 'play'} size={22} color="#fff" />
        </PressableScale>
        <Ctl icon="skip-forward" label="Keyingi" onPress={skip} />
        <Ctl icon={voice ? 'volume-2' : 'volume-x'} label={voice ? 'Ovoz' : 'Ovozsiz'} onPress={() => setVoice((v) => !v)} />
      </View>
    </View>
  );
}

function Ctl({ icon, label, onPress }: { icon: 'rotate-ccw' | 'skip-forward' | 'volume-2' | 'volume-x'; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={s.ctl} accessibilityLabel={label} hitSlop={6}>
      <Icon name={icon} size={18} color={C.text2} />
      <Text style={s.ctlText}>{label}</Text>
    </Pressable>
  );
}

// ---------------- Sahnalar ----------------

function Reveal({ on, children }: { on: boolean; children: React.ReactNode }) {
  if (!on) return null;
  return <Animated.View entering={FadeInDown.duration(320)}>{children}</Animated.View>;
}

function SceneView({ scene, maxShown, shown, gate, given, onAnswer }: {
  scene: Scene; maxShown: number; shown: Set<string | number>; gate: boolean; given: string | null; onAnswer: (o: string) => void;
}) {
  const d = scene.data ?? {};
  const textOf = (x: any) => (typeof x === 'string' ? x : x?.text ?? x?.label ?? '');

  switch (scene.kind) {
    case 'title':
      return (
        <View style={{ gap: 8, paddingVertical: 24, alignItems: 'center' }}>
          <Reveal on={maxShown >= 0}><Text style={[s.big, { textAlign: 'center' }]}>{d.title}</Text></Reveal>
          <Reveal on={maxShown >= 1}><Text style={[A.mut, { textAlign: 'center' }]}>{d.subtitle}</Text></Reveal>
        </View>
      );
    case 'definition':
      return (
        <View style={{ gap: 10 }}>
          <Text style={A.small}>{d.title ?? "Ta'rif"}</Text>
          <Reveal on={maxShown >= 0}><Text style={s.big}>{d.term}</Text></Reveal>
          <Reveal on={maxShown >= 1}><Text style={s.defText}>{d.text}</Text></Reveal>
        </View>
      );
    case 'checkpoint': {
      const right = String(d.answer);
      return (
        <View style={{ gap: 12 }}>
          <Text style={A.small}>{d.title ?? 'Navbat sizda'}</Text>
          <Text style={s.q}>{d.question}</Text>
          <View style={{ gap: 8 }}>
            {(d.options ?? []).map((o: string) => {
              const isRight = given !== null && o === right;
              const isWrong = given === o && o !== right;
              return (
                <PressableScale key={o} disabled={!gate} onPress={() => onAnswer(o)}
                  style={[s.opt, gate && s.optLive, isRight && s.optRight, isWrong && s.optWrong]}>
                  <Text style={{ flex: 1, color: C.text, fontSize: 16, fontWeight: '600' }}>{o}</Text>
                  {isRight ? <Icon name="check" size={18} color="#1E8E5A" /> : isWrong ? <Icon name="x" size={18} color={C.danger} /> : null}
                </PressableScale>
              );
            })}
          </View>
          {shown.has('answer') && Array.isArray(d.solution) ? d.solution.map((x: string, i: number) => <Text key={i} style={A.mut}>{x}</Text>) : null}
        </View>
      );
    }
    default: {
      // bullets, summary va boshqa turlar: sarlavha + ro'yxat
      const list: any[] = d.items ?? d.points ?? d.steps ?? d.lines ?? [];
      return (
        <View style={{ gap: 10 }}>
          <Text style={s.h}>{d.title ?? ''}</Text>
          {d.text ? <Text style={s.defText}>{d.text}</Text> : null}
          {list.map((it, i) => (
            <Reveal key={i} on={i <= maxShown || list.length === 0}>
              <View style={s.bullet}>
                <View style={[s.bulletDot, scene.kind === 'summary' && { backgroundColor: '#1E8E5A' }]}>
                  {scene.kind === 'summary' ? <Icon name="check" size={11} color="#fff" /> : <Text style={s.bulletNum}>{i + 1}</Text>}
                </View>
                <Text style={[A.body, { flex: 1, fontSize: 16 }]}>{textOf(it)}</Text>
              </View>
            </Reveal>
          ))}
        </View>
      );
    }
  }
}

const s = StyleSheet.create({
  player: { backgroundColor: C.surface, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, borderColor: C.hairlineStrong, overflow: 'hidden' },
  stage: { minHeight: 300, padding: 20, paddingTop: 36, backgroundColor: '#FBFBFA', justifyContent: 'center' },
  sceneCount: { position: 'absolute', top: 12, right: 12, paddingHorizontal: 8, height: 22, borderRadius: 999, backgroundColor: C.surface2, justifyContent: 'center' },
  sceneCountText: { color: C.text3, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  big: { color: C.text, fontSize: 26, fontWeight: '700', letterSpacing: -0.6, lineHeight: 31 },
  h: { color: C.text, fontSize: 20, fontWeight: '700', letterSpacing: -0.4 },
  defText: { color: C.text, fontSize: 18, lineHeight: 26 },
  q: { color: C.text, fontSize: 20, fontWeight: '700', letterSpacing: -0.3 },
  bullet: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  bulletDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  bulletNum: { color: '#fff', fontSize: 12, fontWeight: '700' },
  opt: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: 14, borderRadius: 12, backgroundColor: C.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: C.hairlineStrong, opacity: 0.7 },
  optLive: { opacity: 1, borderColor: C.accent, borderWidth: 1 },
  optRight: { opacity: 1, backgroundColor: 'rgba(30,142,90,0.10)', borderColor: 'rgba(30,142,90,0.45)' },
  optWrong: { opacity: 1, backgroundColor: C.likeSoft, borderColor: 'rgba(229,72,77,0.45)' },
  subBar: { minHeight: 64, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'rgba(23,23,23,0.86)', justifyContent: 'center' },
  subText: { color: '#fff', fontSize: 15, lineHeight: 21, textAlign: 'center', fontWeight: '500' },
  track: { height: 3, backgroundColor: C.surface3 },
  trackFill: { height: 3, backgroundColor: C.accent },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingVertical: 10, paddingHorizontal: 8 },
  playBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  ctl: { alignItems: 'center', gap: 3, minWidth: 56 },
  ctlText: { color: C.text3, fontSize: 11, fontWeight: '600' },
});
