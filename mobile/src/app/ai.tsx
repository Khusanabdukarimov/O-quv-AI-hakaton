import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, ScrollViewInstance, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { aiAssist, aiChat, AiTool, AssistResult, ChatMessage, ChatResult, ChatSource } from '@/api/ai';
import { aiStyles as A, Field, GlassCard, GradePicker, SourceBadge, SubjectPicker } from '@/components/ai-ui';
import { Button, Icon, PressableScale, Segmented, tap } from '@/components/ui';
import { useAuth } from '@/auth';
import { C, EASE_OUT, SUBJECTS } from '@/theme';

type Tab = 'chat' | AiTool;
const TABS = [['chat', 'Maslahatchi'], ['lesson_plan', 'Dars rejasi'], ['quiz', 'Test'], ['explain', 'Tushuntirish']] as const;

export default function AiScreen() {
  const [tab, setTab] = useState<Tab>('chat');
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Stack.Screen options={{
        title: 'AI',
        headerRight: () => (
          <Pressable onPress={() => router.push('/ai-video')} hitSlop={10} accessibilityLabel="AI video dars" style={s.headBtn}>
            <Icon name="film" size={16} color={C.accentText} />
            <Text style={s.headBtnText}>Video dars</Text>
          </Pressable>
        ),
      }} />
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10 }}>
        <Segmented items={TABS} value={tab} onChange={setTab} />
      </View>
      {tab === 'chat' ? <Chat /> : <ToolForm key={tab} tool={tab} />}
    </View>
  );
}

// ---------------- Maslahatchi ----------------

type Msg = { role: 'user' | 'assistant'; text: string; at?: string; result?: ChatResult };
const HISTORY_MAX = 30;
const historyKey = (username: string) => `oquvai-maslahatchi-${username}`;
const SUGGESTED = ['Formativ baholashni qanday boshlay?', 'Sinfdagi shovqinni qanday kamaytiraman?', "Dars oxirida nimani tekshirish kerak?"];

function Chat() {
  const { user } = useAuth();
  const username = user?.username;
  const [msgs, setMsgsRaw] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);
  const insets = useSafeAreaInsets();

  const setMsgs = (m: Msg[]) => {
    const kept = m.slice(-HISTORY_MAX);
    setMsgsRaw(kept);
    if (!username) return;
    (kept.length ? AsyncStorage.setItem(historyKey(username), JSON.stringify(kept)) : AsyncStorage.removeItem(historyKey(username))).catch(() => {});
  };

  useEffect(() => {
    if (!username) { setMsgsRaw([]); return; }
    let alive = true;
    AsyncStorage.getItem(historyKey(username)).then((raw) => {
      if (!alive || !raw) return;
      const v = JSON.parse(raw);
      if (Array.isArray(v)) setMsgsRaw((cur) => (cur.length ? cur : v.filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string').slice(-HISTORY_MAX)));
    }).catch(() => {});
    return () => { alive = false; };
  }, [username]);

  const send = async (q: string) => {
    const t = q.trim();
    if (!t || busy) return;
    tap();
    const next: Msg[] = [...msgs, { role: 'user', text: t, at: new Date().toISOString() }];
    setMsgs(next); setText(''); setBusy(true); setErr('');
    try {
      const history: ChatMessage[] = next.slice(-20).map((m) => ({ role: m.role, text: m.text, at: m.at }));
      const r = await aiChat(history);
      setMsgs([...next, { role: 'assistant', text: r.reply, at: new Date().toISOString(), result: r }]);
    } catch (e: any) {
      setErr(e?.message ?? 'Xato');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60); }, [msgs.length, busy]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        {msgs.length === 0 ? (
          <View style={{ gap: 14, paddingTop: 12 }}>
            <View style={s.hero}>
              <View style={s.heroIcon}><Icon name="star" size={20} color={C.accent} /></View>
              <Text style={A.h}>Metodik maslahatchi</Text>
            </View>
            <View style={s.suggest}>
              {SUGGESTED.map((q) => (
                <PressableScale key={q} onPress={() => send(q)} style={s.suggestChip}>
                  <Text style={s.suggestText}>{q}</Text>
                </PressableScale>
              ))}
            </View>
          </View>
        ) : null}
        {msgs.map((m, i) => (m.role === 'user' ? <UserBubble key={i} text={m.text} /> : <BotBubble key={i} m={m} />))}
        {busy ? <TypingDots /> : null}
        {err ? <Text style={{ color: C.danger, fontSize: 14 }}>{err}</Text> : null}
        {msgs.length > 0 && !busy ? (
          <PressableScale onPress={() => { tap(); setMsgs([]); setErr(''); }} accessibilityLabel="Yangi suhbat" style={s.newChat}>
            <Text style={s.newChatText}>Yangi suhbat</Text>
          </PressableScale>
        ) : null}
      </ScrollView>
      <View style={[s.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <TextInput value={text} onChangeText={setText} placeholder="Savol yozing" placeholderTextColor={C.text3}
          style={s.composerInput} multiline onSubmitEditing={() => send(text)} blurOnSubmit returnKeyType="send" />
        <PressableScale onPress={() => send(text)} disabled={!text.trim() || busy} accessibilityLabel="Yuborish"
          style={[s.sendBtn, (!text.trim() || busy) && { opacity: 0.4 }]}>
          <Icon name="arrow-up" size={18} color="#fff" />
        </PressableScale>
      </View>
    </KeyboardAvoidingView>
  );
}

function UserBubble({ text }: { text: string }) {
  return (
    <Animated.View entering={FadeInDown.duration(220)} style={s.userBubble}>
      <Text style={{ color: '#fff', fontSize: 15, lineHeight: 21 }}>{text}</Text>
    </Animated.View>
  );
}

function BotBubble({ m }: { m: Msg }) {
  const r = m.result;
  return (
    <Animated.View entering={FadeInDown.duration(240)} style={s.botBubble}>
      {r ? <SourceBadge source={r.source} /> : null}
      <Text style={A.body}>{m.text}</Text>
      {r && !r.covered ? (
        <View style={s.note}><Icon name="book" size={13} color={C.text2} /><Text style={s.noteText}>Kitoblarda topilmadi — umumiy tajriba</Text></View>
      ) : null}
      {r?.clarify ? (
        <View style={s.clarify}><Icon name="help-circle" size={15} color={C.accentText} /><Text style={s.clarifyText}>{r.clarify}</Text></View>
      ) : null}
      {r?.sources?.length ? (
        <View style={{ gap: 6 }}>
          {r.sources.map((src, i) => <SourceChip key={i} src={src} />)}
        </View>
      ) : null}
    </Animated.View>
  );
}

function SourceChip({ src }: { src: ChatSource }) {
  const [open, setOpen] = useState(false);
  return (
    <Pressable onPress={() => setOpen((o) => !o)} style={[s.srcChip, open && s.srcChipOpen]} accessibilityRole="button">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="bookmark" size={13} color={C.accentText} />
        <Text style={s.srcTitle} numberOfLines={open ? undefined : 1}>{src.book.replace(/^Namuna manba:\s*/, '')} · {src.section}{src.page ? `, ${src.page}-bet` : ''}</Text>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={14} color={C.text3} />
      </View>
      {open ? <Text style={s.srcSnippet}>{src.snippet}</Text> : null}
    </Pressable>
  );
}

function Dot({ delay }: { delay: number }) {
  const o = useSharedValue(0.3);
  useEffect(() => {
    o.set(withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 320, easing: EASE_OUT }), withTiming(0.3, { duration: 320 })), -1)));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useAnimatedStyle(() => ({ opacity: o.get() }));
  return <Animated.View style={[s.dot, st]} />;
}

function TypingDots() {
  return (
    <View style={[s.botBubble, { flexDirection: 'row', gap: 5, paddingVertical: 14, alignSelf: 'flex-start' }]}>
      <Dot delay={0} /><Dot delay={150} /><Dot delay={300} />
    </View>
  );
}

// ---------------- Dars rejasi / Test / Tushuntirish ----------------

function ToolForm({ tool }: { tool: AiTool }) {
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [grade, setGrade] = useState('6');
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState<'5' | '10'>('5');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [res, setRes] = useState<AssistResult | null>(null);

  const go = async () => {
    if (!topic.trim()) { setErr('Mavzuni yozing'); return; }
    tap(); setBusy(true); setErr(''); setRes(null);
    try {
      setRes(await aiAssist({ tool, subject, grade: Number(grade), topic: topic.trim(), count: tool === 'quiz' ? (Number(count) as 5 | 10) : undefined }));
    } catch (e: any) {
      setErr(e?.message ?? 'Xato');
    } finally {
      setBusy(false);
    }
  };

  const cta = tool === 'lesson_plan' ? 'Dars rejasini tuzish' : tool === 'quiz' ? 'Test tuzish' : 'Tushuntirish';

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
      <GlassCard style={{ gap: 14 }}>
        <SubjectPicker items={SUBJECTS} value={subject} onChange={setSubject} />
        <GradePicker value={grade} onChange={setGrade} />
        <Field label="Mavzu" value={topic} onChangeText={setTopic} placeholder="Masalan: Kasrlarni qo'shish" returnKeyType="done" onSubmitEditing={go} />
        {tool === 'quiz' ? <Segmented items={[['5', '5 ta savol'], ['10', '10 ta savol']] as const} value={count} onChange={setCount} /> : null}
        <Button title={busy ? 'Tayyorlanmoqda…' : cta} icon="zap" kind="accent" onPress={go} disabled={busy} />
        {err ? <Text style={{ color: C.danger, fontSize: 14 }}>{err}</Text> : null}
      </GlassCard>
      {busy ? <View style={{ alignItems: 'center', paddingTop: 8 }}><TypingDots /></View> : null}
      {res ? <Result r={res} /> : null}
    </ScrollView>
  );
}

function Result({ r }: { r: AssistResult }) {
  return (
    <Animated.View entering={FadeInDown.duration(260)} style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <SourceBadge source={r.source} />
        {r.sample_of ? <Text style={s.sampleOf}>{r.sample_of.subject} · {r.sample_of.grade}-sinf · {r.sample_of.topic}</Text> : null}
      </View>
      {r.lesson_plan ? <PlanView r={r} /> : null}
      {r.quiz ? <QuizView r={r} /> : null}
      {r.explanation ? <ExplainView r={r} /> : null}
    </Animated.View>
  );
}

function PlanView({ r }: { r: AssistResult }) {
  const p = r.lesson_plan!;
  const total = p.stages.reduce((a, x) => a + (x.minutes || 0), 0);
  return (
    <>
      <GlassCard>
        <Text style={A.h}>{p.title}</Text>
        <Text style={A.mut}>{p.goal}</Text>
      </GlassCard>
      <GlassCard>
        <Text style={A.small}>Jihozlar</Text>
        {p.materials.map((m, i) => <Row key={i} icon="check" text={m} />)}
      </GlassCard>
      <GlassCard style={{ gap: 0 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
          <Text style={A.small}>Dars bosqichlari</Text>
          <Text style={[A.small, { fontVariant: ['tabular-nums'] }]}>{total} daq</Text>
        </View>
        {p.stages.map((st, i) => (
          <View key={i} style={[s.stage, i > 0 && s.stageLine]}>
            <View style={s.stageMin}><Text style={s.stageMinText}>{st.minutes}′</Text></View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: C.text, fontWeight: '600', fontSize: 15 }}>{st.name}</Text>
              <Text style={A.mut}>{st.activity}</Text>
            </View>
          </View>
        ))}
      </GlassCard>
      <GlassCard>
        <Text style={A.small}>Uyga vazifa</Text>
        <Text style={A.body}>{p.homework}</Text>
      </GlassCard>
    </>
  );
}

function QuizView({ r }: { r: AssistResult }) {
  const q = r.quiz!;
  const [picked, setPicked] = useState<Record<number, number>>({});
  return (
    <>
      <Text style={[A.h, { paddingHorizontal: 2 }]}>{q.title}</Text>
      {q.questions.map((it, i) => {
        const p = picked[i];
        const done = p !== undefined;
        return (
          <GlassCard key={i}>
            <Text style={{ color: C.text, fontWeight: '600', fontSize: 15 }}><Text style={{ color: C.text3 }}>{i + 1}. </Text>{it.question}</Text>
            <View style={{ gap: 6 }}>
              {it.options.map((o, j) => {
                const right = done && j === it.answer;
                const wrong = done && j === p && j !== it.answer;
                return (
                  <Pressable key={j} disabled={done} onPress={() => { tap(); setPicked((x) => ({ ...x, [i]: j })); }}
                    style={[s.opt, right && s.optRight, wrong && s.optWrong]}>
                    <Text style={s.optLetter}>{String.fromCharCode(65 + j)}</Text>
                    <Text style={{ flex: 1, color: C.text, fontSize: 15 }}>{o}</Text>
                    {right ? <Icon name="check" size={16} color="#1E8E5A" /> : wrong ? <Icon name="x" size={16} color={C.danger} /> : null}
                  </Pressable>
                );
              })}
            </View>
            {done ? <Text style={A.mut}>{it.explanation}</Text> : null}
          </GlassCard>
        );
      })}
    </>
  );
}

function ExplainView({ r }: { r: AssistResult }) {
  const e = r.explanation!;
  return (
    <>
      <GlassCard>
        <Text style={A.h}>{e.title}</Text>
        <Text style={A.body}>{e.text}</Text>
      </GlassCard>
      <GlassCard style={{ backgroundColor: C.accentSoft, borderColor: 'transparent' }}>
        <Text style={[A.small, { color: C.accentText }]}>Hayotiy misol</Text>
        <Text style={A.body}>{e.example}</Text>
      </GlassCard>
      <GlassCard>
        <Text style={A.small}>Asosiy fikrlar</Text>
        {e.key_points.map((k, i) => <Row key={i} icon="check-circle" text={k} />)}
      </GlassCard>
    </>
  );
}

function Row({ icon, text }: { icon: 'check' | 'check-circle'; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
      <View style={{ paddingTop: 3 }}><Icon name={icon} size={14} color={C.accent} /></View>
      <Text style={[A.body, { flex: 1 }]}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  headBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 30, borderRadius: 999, backgroundColor: C.accentSoft },
  headBtnText: { color: C.accentText, fontSize: 13, fontWeight: '600' },
  hero: { alignItems: 'center', gap: 10, paddingVertical: 12 },
  heroIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: C.accentSoft, alignItems: 'center', justifyContent: 'center' },
  suggest: { gap: 8 },
  suggestChip: { paddingHorizontal: 14, paddingVertical: 12, borderRadius: 14, backgroundColor: C.glass, borderWidth: StyleSheet.hairlineWidth, borderColor: C.hairlineStrong },
  suggestText: { color: C.text, fontSize: 15 },
  userBubble: { alignSelf: 'flex-end', maxWidth: '84%', backgroundColor: C.accent, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, borderBottomRightRadius: 6 },
  botBubble: { alignSelf: 'stretch', backgroundColor: C.glass, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 18, borderBottomLeftRadius: 6, gap: 10, borderWidth: StyleSheet.hairlineWidth, borderColor: C.hairlineStrong },
  note: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.surface2, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 },
  noteText: { color: C.text2, fontSize: 13 },
  clarify: { flexDirection: 'row', gap: 8, backgroundColor: C.accentSoft, padding: 10, borderRadius: 12, borderLeftWidth: 3, borderLeftColor: C.accent },
  clarifyText: { flex: 1, color: C.accentText, fontSize: 14, lineHeight: 20, fontWeight: '500' },
  srcChip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, backgroundColor: C.surface2, gap: 6 },
  srcChipOpen: { backgroundColor: C.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: C.hairlineStrong },
  srcTitle: { flex: 1, color: C.text2, fontSize: 13, fontWeight: '600' },
  srcSnippet: { color: C.text2, fontSize: 13, lineHeight: 19 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.text3 },
  newChat: { alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: C.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: C.hairlineStrong },
  newChatText: { color: C.accentText, fontSize: 13, fontWeight: '600' },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 8, backgroundColor: C.glass, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.hairline },
  composerInput: { flex: 1, minHeight: 42, maxHeight: 120, borderRadius: 21, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, fontSize: 15, color: C.text, backgroundColor: C.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: C.hairlineStrong },
  sendBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  sampleOf: { color: C.text3, fontSize: 12 },
  stage: { flexDirection: 'row', gap: 12, paddingVertical: 10 },
  stageLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.hairline },
  stageMin: { width: 40, height: 28, borderRadius: 8, backgroundColor: C.accentSoft, alignItems: 'center', justifyContent: 'center' },
  stageMinText: { color: C.accentText, fontWeight: '700', fontSize: 13, fontVariant: ['tabular-nums'] },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, minHeight: 44, borderRadius: 12, backgroundColor: C.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: C.hairlineStrong },
  optRight: { backgroundColor: 'rgba(30,142,90,0.10)', borderColor: 'rgba(30,142,90,0.4)' },
  optWrong: { backgroundColor: C.likeSoft, borderColor: 'rgba(229,72,77,0.4)' },
  optLetter: { width: 22, color: C.text3, fontWeight: '700', fontSize: 13 },
});
