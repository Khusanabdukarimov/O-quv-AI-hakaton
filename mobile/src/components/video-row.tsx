import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import type { Video } from '@/api';
import { ago, count } from '@/lib/format';

import { Avatar, Poster, PressableScale, T } from './ui';

export function VideoCard({ video }: { video: Video }) {
  return (
    <PressableScale scale={0.98} onPress={() => router.push(`/video/${video.id}`)} style={s.card}>
      <Poster gradient={video.poster_gradient} label={video.subject} dur={video.duration_sec} />
      <View style={s.meta}>
        <Avatar user={video.author} size={32} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={[T.h2, { fontSize: 15, lineHeight: 20 }]} numberOfLines={2}>{video.title}</Text>
          <Text style={T.mut} numberOfLines={1}>{video.author.full_name} · {count(video.views)} ko'rish · {ago(video.created_at)}</Text>
        </View>
      </View>
    </PressableScale>
  );
}

export function VideoRowSmall({ video }: { video: Video }) {
  return (
    <PressableScale scale={0.98} onPress={() => router.replace(`/video/${video.id}`)} style={s.row}>
      <Poster gradient={video.poster_gradient} label={video.subject} dur={video.duration_sec} style={{ width: 150, borderRadius: 10 }} playSize={0} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[T.name, { fontSize: 14, lineHeight: 19 }]} numberOfLines={2}>{video.title}</Text>
        <Text style={T.mut} numberOfLines={1}>{video.author.full_name}</Text>
        <Text style={T.mut}>{count(video.views)} ko'rish</Text>
      </View>
    </PressableScale>
  );
}

const s = StyleSheet.create({
  card: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  meta: { flexDirection: 'row', gap: 10 },
  row: { flexDirection: 'row', gap: 12 },
});
