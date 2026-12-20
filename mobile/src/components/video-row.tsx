import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Video } from '@/api';
import { ago, count } from '@/lib/format';
import { C } from '@/theme';

import { Avatar, Poster, T } from './ui';

export function VideoCard({ video }: { video: Video }) {
  return (
    <Pressable onPress={() => router.push(`/video/${video.id}`)} style={s.card}>
      <Poster gradient={video.poster_gradient} label={video.subject} dur={video.duration_sec} big={(video as any).big} />
      <View style={s.meta}>
        <Avatar user={video.author} size={36} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={T.h2} numberOfLines={2}>{video.title}</Text>
          <Text style={T.mut} numberOfLines={1}>{video.author.full_name} · {count(video.views)} ko'rish · {ago(video.created_at)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export function VideoRowSmall({ video }: { video: Video }) {
  return (
    <Pressable onPress={() => router.replace(`/video/${video.id}`)} style={s.row}>
      <Poster gradient={video.poster_gradient} dur={video.duration_sec} style={{ width: 150 }} playSize={28} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[T.name, { fontSize: 14 }]} numberOfLines={2}>{video.title}</Text>
        <Text style={T.mut} numberOfLines={1}>{video.author.full_name}</Text>
        <Text style={T.mut}>{count(video.views)} ko'rish</Text>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { paddingHorizontal: 16, paddingBottom: 20, gap: 10 },
  meta: { flexDirection: 'row', gap: 10 },
  row: { flexDirection: 'row', gap: 10 },
});
