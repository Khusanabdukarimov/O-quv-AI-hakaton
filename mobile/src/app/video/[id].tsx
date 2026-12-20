import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api, Video } from '@/api';
import { useAuth } from '@/auth';
import { Comments } from '@/components/comments';
import { Avatar, Button, Card, ErrorBox, Loading, Poster, T } from '@/components/ui';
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

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => setPlaying((p) => !p)}>
          <Poster gradient={v.poster_gradient} rounded={false} big={(v as any).big} playSize={playing ? 0 : 60} />
          <View style={s.track}><View style={[s.bar, { width: `${(t / Math.max(v.duration_sec, 1)) * 100}%` }]} /></View>
          <Text style={s.time}>{playing ? '❚❚ ' : ''}{duration(t)} / {duration(v.duration_sec)}{chapter ? ` · ${chapter.title}` : ''}</Text>
        </Pressable>

        <View style={{ padding: 16, gap: 14 }}>
          <Text style={T.h1}>{v.title}</Text>
          <Text style={T.mut}>{count(v.views)} ko'rish · {ago(v.created_at)} oldin · {v.subject}</Text>

          <View style={s.row}>
            <Avatar user={v.author} size={42} />
            <Pressable style={{ flex: 1 }} onPress={() => router.push(`/user/${v.author.username}`)}>
              <Text style={T.name}>{v.author.full_name}</Text>
              <Text style={T.mut}>{v.author.subject}</Text>
            </Pressable>
            {!isMine ? <Button small title={following ? 'Obunadasiz' : "Obuna bo'lish"} ghost={!!following} onPress={follow} /> : null}
          </View>

          <View style={s.row}>
            <Button small ghost title={`${v.liked ? '♥' : '♡'} ${count(v.like_count)}`} onPress={like} style={v.liked ? { borderColor: C.danger } : undefined} />
            <Button small ghost title={`💬 ${count(v.comment_count)}`} onPress={() => {}} />
          </View>

          {v.description ? (
            <Card style={{ padding: 12 }}>
              <Text style={T.body} numberOfLines={showDesc ? undefined : 3}>{v.description}</Text>
              <Text style={{ color: C.pri, marginTop: 6, fontWeight: '600' }} onPress={() => setShowDesc((x) => !x)}>{showDesc ? 'Yopish' : "Ko'proq"}</Text>
            </Card>
          ) : null}

          {v.chapters.length ? (
            <View style={{ gap: 8 }}>
              <Text style={T.h2}>Bo'limlar</Text>
              {v.chapters.map((c) => (
                <Pressable key={c.start} onPress={() => { setT(c.start); setPlaying(true); }}>
                  <Card style={chapter?.start === c.start ? { ...s.chapter, borderColor: C.pri } : s.chapter}>
                    <Text style={{ color: C.pri, fontWeight: '700', width: 52 }}>{duration(c.start)}</Text>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={T.name}>{c.title}</Text>
                      {c.points.map((p) => <Text key={p} style={T.mut}>• {p}</Text>)}
                    </View>
                  </Card>
                </Pressable>
              ))}
            </View>
          ) : null}

          <Text style={T.h2}>Izohlar</Text>
          <Comments target="video" id={v.id} onAdded={() => setData((x) => x && { ...x, comment_count: x.comment_count + 1 })} />

          <Text style={[T.h2, { marginTop: 8 }]}>Keyingi videolar</Text>
          {more.data?.items.filter((x: Video) => x.id !== v.id).slice(0, 6).map((x: Video) => <VideoRowSmall key={x.id} video={x} />)}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { height: 3, backgroundColor: C.line },
  bar: { height: 3, backgroundColor: C.pri },
  time: { position: 'absolute', left: 10, bottom: 10, color: '#fff', fontSize: 12, fontWeight: '600', backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, overflow: 'hidden' },
  chapter: { flexDirection: 'row', gap: 10, padding: 12 },
});
