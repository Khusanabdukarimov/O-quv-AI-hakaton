import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { api, Post, User, Video } from '@/api';
import { useAuth } from '@/auth';
import { count, gradientColors } from '@/lib/format';
import { useLoad } from '@/lib/use-load';
import { C } from '@/theme';

import { LinearGradient } from 'expo-linear-gradient';
import { PostCard } from './post-card';
import { Avatar, Button, Empty, ErrorBox, Loading, T } from './ui';
import { VideoCard } from './video-row';

type Tab = 'posts' | 'shorts' | 'videos';
type Row = { kind: 'post'; p: Post } | { kind: 'video'; v: Video } | { kind: 'grid'; vs: Video[] };

export function ProfileView({ username, own }: { username: string; own?: boolean }) {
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
      data={list.data ?? []}
      keyExtractor={(r, i) => (r.kind === 'post' ? r.p.id : r.kind === 'video' ? r.v.id : `g${i}`)}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => { prof.reload(); list.reload(); }} tintColor={C.pri} />}
      ListHeaderComponent={
        <View>
          <Header u={u} isMe={isMe} own={own} onFollow={follow} onLogout={logout} />
          <View style={s.tabs}>
            {([['posts', 'Fikrlar'], ['shorts', 'Shorts'], ['videos', 'Videolar']] as const).map(([k, l]) => (
              <Pressable key={k} style={[s.tab, tab === k && s.tabOn]} onPress={() => setTab(k)}>
                <Text style={[s.tabText, tab === k && { color: C.ink, fontWeight: '700' }]}>{l}</Text>
              </Pressable>
            ))}
          </View>
          {tab !== 'posts' ? <View style={{ height: 12 }} /> : null}
        </View>
      }
      renderItem={({ item }) =>
        item.kind === 'post' ? <PostCard post={item.p} onChange={updatePost} /> :
        item.kind === 'video' ? <VideoCard video={item.v} /> :
        <View style={s.grid}>{item.vs.map((v) => <ShortTile key={v.id} v={v} />)}{Array.from({ length: 3 - item.vs.length }).map((_, i) => <View key={i} style={{ flex: 1 }} />)}</View>
      }
      ListEmptyComponent={list.loading ? <Loading /> : list.error ? <ErrorBox message={list.error} onRetry={list.reload} /> : <Empty>{isMe ? "Hali hech narsa joylamadingiz." : "Hali hech narsa yo'q."}</Empty>}
    />
  );
}

function ShortTile({ v }: { v: Video }) {
  const [a, b] = gradientColors(v.poster_gradient);
  return (
    <Pressable style={{ flex: 1 }} onPress={() => router.push('/shorts')}>
      <LinearGradient colors={[a, b]} style={s.tile}>
        <Text style={s.tileText} numberOfLines={3}>{v.title}</Text>
        <Text style={s.tileViews}>▶ {count(v.views)}</Text>
      </LinearGradient>
    </Pressable>
  );
}

function Header({ u, isMe, own, onFollow, onLogout }: { u: User; isMe: boolean; own?: boolean; onFollow: () => void; onLogout: () => void }) {
  return (
    <View style={s.head}>
      <View style={[s.cover, { backgroundColor: u.avatar_color }]} />
      <View style={{ paddingHorizontal: 16, marginTop: -36, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <View style={s.avRing}><Avatar user={u} size={76} link={false} /></View>
          {isMe ? (own ? <Button small ghost title="Chiqish" onPress={onLogout} /> : null) : (
            <Button small title={u.is_following ? 'Obunadasiz' : "Obuna bo'lish"} ghost={u.is_following} onPress={onFollow} />
          )}
        </View>
        <View>
          <Text style={T.h1}>{u.full_name}</Text>
          <Text style={T.mut}>@{u.username}{u.role === 'teacher' ? ' · O\'qituvchi' : ' · O\'quvchi'}</Text>
        </View>
        {u.subject || u.grades || u.region ? (
          <Text style={{ color: C.ink }}>{[u.subject, u.grades, u.region && `📍 ${u.region}`].filter(Boolean).join(' · ')}</Text>
        ) : null}
        {u.bio ? <Text style={T.body}>{u.bio}</Text> : null}
        <View style={{ flexDirection: 'row', gap: 18 }}>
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
  <Text style={T.mut}><Text style={{ color: C.ink, fontWeight: '700' }}>{count(n)}</Text> {l}</Text>
);

const s = StyleSheet.create({
  head: { backgroundColor: C.card, paddingBottom: 16 },
  cover: { height: 90, opacity: 0.85 },
  avRing: { borderWidth: 4, borderColor: C.card, borderRadius: 44 },
  tabs: { flexDirection: 'row', backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.line, borderTopWidth: 1, borderTopColor: C.line },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: C.pri },
  tabText: { color: C.mut, fontSize: 15 },
  grid: { flexDirection: 'row', gap: 4, paddingHorizontal: 4, marginBottom: 4 },
  tile: { aspectRatio: 9 / 16, borderRadius: 8, padding: 8, justifyContent: 'space-between' },
  tileText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  tileViews: { color: '#fff', fontSize: 12, fontWeight: '700' },
});
