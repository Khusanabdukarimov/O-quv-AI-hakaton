import { BottomTabBarHeightContext } from 'expo-router/tabs';
import { router } from 'expo-router';
import { useContext, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { api, Post, User, Video } from '@/api';
import { useAuth } from '@/auth';
import { count, gradientColors } from '@/lib/format';
import { useLoad } from '@/lib/use-load';
import { C } from '@/theme';

import { LinearGradient } from 'expo-linear-gradient';
import { PostCard } from './post-card';
import { Avatar, Button, Empty, ErrorBox, Icon, Loading, PressableScale, Segmented, T } from './ui';
import { VideoCard } from './video-row';

type Tab = 'posts' | 'shorts' | 'videos';
const TABS = [['posts', 'Fikrlar'], ['shorts', 'Shorts'], ['videos', 'Videolar']] as const;
type Row = { kind: 'post'; p: Post } | { kind: 'video'; v: Video } | { kind: 'grid'; vs: Video[] };

export function ProfileView({ username, own }: { username: string; own?: boolean }) {
  const tabH = useContext(BottomTabBarHeightContext) ?? 0;
  const { user: me, logout } = useAuth();
  const [tab, setTab] = useState<Tab>('posts');
  const prof = useLoad(() => api.user(username), [username, me?.username]);
  const list = useLoad<Row[]>(async () => {
    if (tab === 'posts') return (await api.userPosts(username)).items.map((p) => ({ kind: 'post' as const, p }));
    const vs = (await api.userVideos(username, tab === 'shorts' ? 'short' : 'long')).items;
    if (tab === 'videos') return vs.map((v) => ({ kind: 'video' as const, v }));
    const rows: Row[] = [];
    for (let i = 0; i < vs.length; i += 3) rows.push({ kind: 'grid', vs: vs.slice(i, i + 3) });
    return rows;
  }, [username, tab, me?.username]);

  if (prof.error) return <ErrorBox message={prof.error} onRetry={prof.reload} />;
  const u = prof.data;
  if (!u) return <Loading />;

  const isMe = me?.username === u.username;
  const follow = async () => {
    if (!me) return router.push('/login');
    const on = !u.is_following;
    prof.setData({ ...u, is_following: on, followers_count: u.followers_count + (on ? 1 : -1) });
    try {
      const r = await api.follow(u.username, on);
      prof.setData((x) => x && { ...x, is_following: r.following, followers_count: r.followers_count });
    } catch {
      prof.setData(u);
    }
  };
  const updatePost = (p: Post) => list.setData((rows) => rows && rows.map((r) => (r.kind === 'post' && r.p.id === p.id ? { kind: 'post', p } : r)));

  return (
    <FlatList
        contentContainerStyle={{ paddingBottom: tabH + 16 }}
      data={list.data ?? []}
      keyExtractor={(r, i) => (r.kind === 'post' ? r.p.id : r.kind === 'video' ? r.v.id : `g${i}`)}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => { prof.reload(); list.reload(); }} tintColor={C.text3} />}
      ListHeaderComponent={
        <View>
          <Header u={u} isMe={isMe} own={own} onFollow={follow} onLogout={logout} />
          <Segmented items={TABS} value={tab} onChange={setTab} style={{ marginHorizontal: 16, marginTop: 16, marginBottom: 4 }} />
          {tab !== 'posts' ? <View style={{ height: 12 }} /> : null}
        </View>
      }
      renderItem={({ item }) =>
        item.kind === 'post' ? <PostCard post={item.p} onChange={updatePost} /> :
        item.kind === 'video' ? <VideoCard video={item.v} /> :
        <View style={s.grid}>{item.vs.map((v) => <ShortTile key={v.id} v={v} />)}{Array.from({ length: 3 - item.vs.length }).map((_, i) => <View key={i} style={{ flex: 1 }} />)}</View>
      }
      ListEmptyComponent={list.loading ? <Loading /> : list.error ? <ErrorBox message={list.error} onRetry={list.reload} /> : <Empty icon={tab === 'posts' ? 'message-circle' : 'video'} title={isMe ? 'Hali hech narsa joylamadingiz' : "Hali hech narsa yo'q"} />}
    />
  );
}

function ShortTile({ v }: { v: Video }) {
  const [a, b] = gradientColors(v.poster_gradient);
  return (
    <PressableScale scale={0.97} style={{ flex: 1 }} onPress={() => router.push('/shorts')}>
      <LinearGradient colors={[a, b]} style={s.tile}>
        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.55)']} style={StyleSheet.absoluteFill} />
        <View />
        <View style={{ gap: 4 }}>
          <Text style={s.tileText} numberOfLines={3}>{v.title}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="play" size={11} color="#fff" /><Text style={s.tileViews}>{count(v.views)}</Text></View>
        </View>
      </LinearGradient>
    </PressableScale>
  );
}

function Header({ u, isMe, own, onFollow, onLogout }: { u: User; isMe: boolean; own?: boolean; onFollow: () => void; onLogout: () => void }) {
  return (
    <View style={s.head}>
      <LinearGradient colors={[u.avatar_color || C.accent, '#1B1B1B']} start={{ x: 0, y: 0 }} end={{ x: 1.4, y: 1.4 }} style={s.cover} />
      <View style={{ paddingHorizontal: 16, marginTop: -38, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <View style={s.avRing}><Avatar user={u} size={76} link={false} /></View>
          {isMe ? (own ? <Button small kind="secondary" title="Chiqish" icon="log-out" onPress={onLogout} /> : null) : (
            <Button small title={u.is_following ? 'Obunadasiz' : "Obuna bo'lish"} kind={u.is_following ? 'secondary' : 'primary'} onPress={onFollow} />
          )}
        </View>
        <View style={{ gap: 2 }}>
          <Text style={[T.h1, { fontSize: 22 }]}>{u.full_name}</Text>
          <Text style={T.mut}>@{u.username} · {u.role === 'teacher' ? "O'qituvchi" : "O'quvchi"}</Text>
        </View>
        {u.bio ? <Text style={[T.body, { color: C.text2 }]}>{u.bio}</Text> : null}
        {u.subject || u.grades || u.region ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {[u.subject, u.grades].filter(Boolean).map((x) => <Text key={x} style={s.fact}>{x}</Text>)}
            {u.region ? <View style={[s.factRow]}><Icon name="map-pin" size={11} color={C.text2} /><Text style={{ fontSize: 12, color: C.text2 }}>{u.region}</Text></View> : null}
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 16, flexWrap: 'wrap' }}>
          <Stat n={u.followers_count} l="obunachi" />
          <Stat n={u.following_count} l="obuna" />
          <Stat n={u.posts_count} l="fikr" />
          <Stat n={u.videos_count} l="video" />
        </View>
      </View>
    </View>
  );
}

const Stat = ({ n, l }: { n: number; l: string }) => (
  <Text style={T.mut}><Text style={{ color: C.text, fontWeight: '600' }}>{count(n)}</Text> {l}</Text>
);

const s = StyleSheet.create({
  head: { backgroundColor: C.surface, paddingBottom: 18, marginHorizontal: 16, marginTop: 16, borderRadius: 18, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: C.hairlineStrong },
  cover: { height: 100 },
  avRing: { borderWidth: 4, borderColor: C.surface, borderRadius: 44 },
  fact: { fontSize: 12, color: C.text2, backgroundColor: C.surface2, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  factRow: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.surface2, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  grid: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, marginBottom: 6 },
  tile: { aspectRatio: 9 / 16, borderRadius: 12, padding: 10, justifyContent: 'space-between', overflow: 'hidden' },
  tileText: { color: '#fff', fontSize: 12, fontWeight: '600', lineHeight: 16 },
  tileViews: { color: '#fff', fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
