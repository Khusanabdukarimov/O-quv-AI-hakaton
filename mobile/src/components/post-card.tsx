import { router } from 'expo-router';
import { Share, StyleSheet, Text, View } from 'react-native';

import { api, Post } from '@/api';
import { useAuth } from '@/auth';
import { ago, count } from '@/lib/format';
import { C } from '@/theme';

import { Avatar, Icon, PressableScale, T, tap } from './ui';

export function RichText({ text }: { text: string }) {
  const parts = text.split(/(#[\p{L}\p{N}_ʻ’']+)/u);
  return (
    <Text style={T.body}>
      {parts.map((p, i) => (i % 2 ? <Text key={i} style={{ color: C.accentText, fontWeight: '500' }}>{p}</Text> : p))}
    </Text>
  );
}

function Action({ icon, label, color = C.text3, onPress, a11y }: { icon: Parameters<typeof Icon>[0]['name']; label?: string; color?: string; onPress: () => void; a11y: string }) {
  return (
    <PressableScale scale={0.92} onPress={onPress} hitSlop={10} accessibilityLabel={a11y} style={s.act}>
      <Icon name={icon} size={17} color={color} />
      {label !== undefined ? <Text style={[s.actText, { color }]}>{label}</Text> : null}
    </PressableScale>
  );
}

export function PostCard({ post, onChange, detail }: { post: Post; onChange: (p: Post) => void; detail?: boolean }) {
  const { user } = useAuth();
  const toggleLike = async () => {
    if (!user) return router.push('/login');
    const on = !post.liked;
    if (on) tap();
    onChange({ ...post, liked: on, like_count: post.like_count + (on ? 1 : -1) });
    try {
      const r = await api.likePost(post.id, on);
      onChange({ ...post, liked: r.liked, like_count: r.like_count });
    } catch {
      onChange(post);
    }
  };
  const share = () => Share.share({ message: `${post.author.full_name}: ${post.text}` }).catch(() => {});

  return (
    <PressableScale scale={detail ? 1 : 0.99} disabled={detail} onPress={() => router.push(`/post/${post.id}`)} style={s.wrap}>
      <Avatar user={post.author} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={s.head}>
          <Text style={T.name} numberOfLines={1} onPress={() => router.push(`/user/${post.author.username}`)}>{post.author.full_name}</Text>
          <Text style={T.mut} numberOfLines={1}>@{post.author.username} · {ago(post.created_at)}</Text>
        </View>
        {post.subject ? <Text style={s.subject}>{post.subject}</Text> : null}
        <View style={{ marginTop: 4 }}><RichText text={post.text} /></View>
        <View style={s.actions}>
          <Action icon="heart" a11y="Yoqtirish" label={count(post.like_count)} color={post.liked ? C.like : C.text3} onPress={toggleLike} />
          <Action icon="message-circle" a11y="Izohlar" label={count(post.comment_count)} onPress={() => router.push(`/post/${post.id}`)} />
          <Action icon="share" a11y="Ulashish" onPress={share} />
        </View>
      </View>
    </PressableScale>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 16, backgroundColor: C.bg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.hairlineStrong },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: 6, flexShrink: 1 },
  subject: { color: C.text3, fontSize: 12, fontWeight: '500' },
  actions: { flexDirection: 'row', gap: 22, marginTop: 10 },
  act: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 2 },
  actText: { fontSize: 13, fontVariant: ['tabular-nums'] },
});
