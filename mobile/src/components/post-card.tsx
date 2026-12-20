import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { api, Post } from '@/api';
import { useAuth } from '@/auth';
import { ago, count } from '@/lib/format';
import { C } from '@/theme';

import { Avatar, T } from './ui';

export function RichText({ text }: { text: string }) {
  const parts = text.split(/(#[\p{L}\p{N}_ʻ’']+)/u);
  return (
    <Text style={T.body}>
      {parts.map((p, i) => (i % 2 ? <Text key={i} style={{ color: C.pri }}>{p}</Text> : p))}
    </Text>
  );
}

export function PostCard({ post, onChange, detail }: { post: Post; onChange: (p: Post) => void; detail?: boolean }) {
  const { user } = useAuth();
  const toggleLike = async () => {
    if (!user) return router.push('/login');
    const on = !post.liked;
    onChange({ ...post, liked: on, like_count: post.like_count + (on ? 1 : -1) });
    try {
      const r = await api.likePost(post.id, on);
      onChange({ ...post, liked: r.liked, like_count: r.like_count });
    } catch {
      onChange(post);
    }
  };
  return (
    <Pressable disabled={detail} onPress={() => router.push(`/post/${post.id}`)} style={s.wrap}>
      <Avatar user={post.author} />
      <View style={{ flex: 1, gap: 4 }}>
        <View style={s.head}>
          <Text style={T.name} numberOfLines={1} onPress={() => router.push(`/user/${post.author.username}`)}>{post.author.full_name}</Text>
          <Text style={T.mut}>· {ago(post.created_at)}</Text>
        </View>
        {post.subject ? <Text style={s.subject}>{post.subject}</Text> : null}
        <RichText text={post.text} />
        <View style={s.actions}>
          <Pressable onPress={toggleLike} hitSlop={8} style={s.act} accessibilityLabel="Yoqtirish">
            <Text style={[s.actText, post.liked && { color: C.danger }]}>{post.liked ? '♥' : '♡'} {count(post.like_count)}</Text>
          </Pressable>
          <Pressable onPress={() => router.push(`/post/${post.id}`)} hitSlop={8} style={s.act} accessibilityLabel="Izohlar">
            <Text style={s.actText}>💬 {count(post.comment_count)}</Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', gap: 12, padding: 16, backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.line },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  subject: { alignSelf: 'flex-start', color: C.pri, backgroundColor: C.soft, fontSize: 12, fontWeight: '600', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },
  actions: { flexDirection: 'row', gap: 28, marginTop: 6 },
  act: { paddingVertical: 4 },
  actText: { color: C.mut, fontSize: 14 },
});
