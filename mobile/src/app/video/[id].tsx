import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { api, Video } from '@/api';
import { useAuth } from '@/auth';
import { Comments } from '@/components/comments';
import { Avatar, Button, ErrorBox, Icon, Loading, Poster, PressableScale, T, tap } from '@/components/ui';
import { VideoRowSmall } from '@/components/video-row';
import { ago, count, duration } from '@/lib/format';
import { useLoad } from '@/lib/use-load';
import { C } from '@/theme';

export default function VideoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { data: v, setData, error, reload } = useLoad(() => api.video(id), [id]);
  const more = useLoad(() => api.videos({ kind: 'long' }), []);
  const [following, setFollowing] = useState<boolean | null>(null);
  const [showDesc, setShowDesc] = useState(false);

  // Soxta pleyer: haqiqiy video fayl bo'lmaganda vaqtni simulyatsiya qiladi.
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    setT(0);
    setPlaying(false);
  }, [id]);
  useEffect(() => {
    if (!playing || !v) return;
    timer.current = setInterval(() => setT((x) => (x + 1 >= v.duration_sec ? (setPlaying(false), v.duration_sec) : x + 1)), 1000 / 8);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [playing, v]);

  useEffect(() => {
    if (v) api.user(v.author.username).then((u) => setFollowing(u.is_following)).catch(() => {});
  }, [v?.author.username, user?.username]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!v) return <Loading />;

  const like = async () => {
    if (!user) return router.push('/login');
    const on = !v.liked;
    if (on) tap();
    setData({ ...v, liked: on, like_count: v.like_count + (on ? 1 : -1) });
    try {
      const r = await api.likeVideo(v.id, on);
      setData((x) => x && { ...x, ...r });
    } catch {
      setData(v);
    }
  };
  const follow = async () => {
    if (!user) return router.push('/login');
    const on = !following;
    setFollowing(on);
    try {
      await api.follow(v.author.username, on);
    } catch {
      setFollowing(!on);
    }
  };
  const chapter = [...v.chapters].reverse().find((c) => c.start <= t);
  const isMine = user?.username === v.author.username;
  const pct = (t / Math.max(v.duration_sec, 1)) * 100;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => setPlaying((p) => !p)} accessibilityLabel={playing ? 'Pauza' : 'Ijro etish'}>
          <Poster gradient={v.poster_gradient} label={v.subject} rounded={false} center playSize={playing ? 0 : 60} />
          <View style={s.track}><View style={[s.bar, { width: `${pct}%` }]} /></View>
          <Text style={s.time}>{duration(t)} / {duration(v.duration_sec)}{chapter ? `  ·  ${chapter.title}` : ''}</Text>
        </Pressable>

        <View style={{ padding: 16, gap: 16 }}>
          <View style={{ gap: 6 }}>
            <Text style={[T.h1, { fontSize: 20, lineHeight: 25 }]}>{v.title}</Text>
            <Text style={T.mut}>{count(v.views)} ko'rish · {ago(v.created_at)} · {v.subject}</Text>
          </View>

          <View style={s.row}>
            <Avatar user={v.author} size={40} />
            <Pressable style={{ flex: 1 }} onPress={() => router.push(`/user/${v.author.username}`)}>
              <Text style={T.name}>{v.author.full_name}</Text>
              <Text style={T.mut}>{v.author.subject}</Text>
            </Pressable>
            {!isMine ? <Button small title={following ? 'Obunadasiz' : "Obuna bo'lish"} kind={following ? 'secondary' : 'primary'} onPress={follow} /> : null}
          </View>

          <View style={s.row}>
            <PressableScale scale={0.95} onPress={like} style={[s.pill, v.liked && { backgroundColor: C.likeSoft, borderColor: 'transparent' }]}>
              <Icon name="heart" size={16} color={v.liked ? C.like : C.text} /><Text style={[s.pillText, v.liked && { color: C.like }]}>{count(v.like_count)}</Text>
            </PressableScale>
            <PressableScale scale={0.95} onPress={() => Share.share({ message: `${v.title} — OquvAI` }).catch(() => {})} style={s.pill}>
              <Icon name="share" size={16} color={C.text} /><Text style={s.pillText}>Ulashish</Text>
            </PressableScale>
          </View>

          {v.description ? (
            <Pressable onPress={() => setShowDesc((x) => !x)} style={s.desc}>
              <Text style={[T.body, { fontSize: 14, lineHeight: 21 }]} numberOfLines={showDesc ? undefined : 3}>{v.description}</Text>
              <Text style={{ color: C.text, marginTop: 6, fontWeight: '600', fontSize: 13 }}>{showDesc ? 'Yopish' : "Ko'proq"}</Text>
            </Pressable>
          ) : null}

          {v.chapters.length ? (
            <View style={{ gap: 6 }}>
              <Text style={T.h2}>Bo'limlar</Text>
              {v.chapters.map((c) => {
                const on = chapter?.start === c.start;
                return (
                  <PressableScale scale={0.98} key={c.start} onPress={() => { setT(c.start); setPlaying(true); }} style={[s.chapter, on && { backgroundColor: C.surface2 }]}>
                    <Text style={[s.ts, on && { backgroundColor: C.accent, color: '#fff' }]}>{duration(c.start)}</Text>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={[T.name, { fontSize: 14 }]}>{c.title}</Text>
                      {on ? c.points.map((p) => <Text key={p} style={{ color: C.text2, fontSize: 13 }}>•  {p}</Text>) : null}
                    </View>
                  </PressableScale>
                );
              })}
            </View>
          ) : null}

          <Text style={T.h2}>Izohlar <Text style={T.mut}>{v.comment_count}</Text></Text>
          <Comments target="video" id={v.id} onAdded={() => setData((x) => x && { ...x, comment_count: x.comment_count + 1 })} />

          <Text style={[T.h2, { marginTop: 8 }]}>Keyingi videolar</Text>
          <View style={{ gap: 14 }}>
            {more.data?.items.filter((x: Video) => x.id !== v.id).slice(0, 6).map((x: Video) => <VideoRowSmall key={x.id} video={x} />)}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { height: 2, backgroundColor: C.surface3 },
  bar: { height: 2, backgroundColor: C.accent },
  time: { position: 'absolute', left: 10, top: 10, color: '#fff', fontSize: 12, fontWeight: '500', fontVariant: ['tabular-nums'], backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 14, borderRadius: 999, backgroundColor: C.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,0.18)' },
  pillText: { fontSize: 14, fontWeight: '500', color: C.text, fontVariant: ['tabular-nums'] },
  desc: { backgroundColor: C.surface2, borderRadius: 12, padding: 12 },
  chapter: { flexDirection: 'row', gap: 12, padding: 10, borderRadius: 12, alignItems: 'flex-start' },
  ts: { fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'], color: C.text2, backgroundColor: C.surface2, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden', minWidth: 46, textAlign: 'center' },
});
