import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api, Video } from '@/api';
import { useAuth } from '@/auth';
import { Comments } from '@/components/comments';
import { Avatar, ErrorBox, Loading } from '@/components/ui';
import { count, gradientColors } from '@/lib/format';
import { useLoad } from '@/lib/use-load';
import { C } from '@/theme';

export default function ShortsScreen() {
  const { user } = useAuth();
  const { data, setData, error, reload } = useLoad(() => api.videos({ kind: 'short' }), [user?.username]);
  const [h, setH] = useState(0);
  const [active, setActive] = useState<string | null>(null);
  const [commentsFor, setCommentsFor] = useState<Video | null>(null);

  const onViewable = useRef(({ viewableItems }: { viewableItems: { item: unknown }[] }) => {
    if (viewableItems[0]) setActive((viewableItems[0].item as Video).id);
  }).current;

  const update = (v: Video) => setData((d) => d && { ...d, items: d.items.map((x) => (x.id === v.id ? v : x)) });

  const like = async (v: Video) => {
    if (!user) return router.push('/login');
    const on = !v.liked;
    update({ ...v, liked: on, like_count: v.like_count + (on ? 1 : -1) });
    try {
      const r = await api.likeVideo(v.id, on);
      update({ ...v, liked: r.liked, like_count: r.like_count });
    } catch {
      update(v);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
      {error ? <ErrorBox message={error} onRetry={reload} /> : !data || !h ? <Loading /> : (
        <FlatList
          data={data.items}
          keyExtractor={(v) => v.id}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          decelerationRate="fast"
          getItemLayout={(_, i) => ({ length: h, offset: h * i, index: i })}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          renderItem={({ item }) => (
            <Short video={item} height={h} active={item.id === active} onLike={() => like(item)} onComments={() => setCommentsFor(item)} />
          )}
        />
      )}
      <Modal visible={!!commentsFor} animationType="slide" transparent onRequestClose={() => setCommentsFor(null)}>
        <Pressable style={s.backdrop} onPress={() => setCommentsFor(null)} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.sheet}>
          <View style={s.sheetHead}>
            <Text style={{ fontWeight: '700', fontSize: 16, color: C.ink }}>Izohlar</Text>
            <Pressable onPress={() => setCommentsFor(null)} hitSlop={10}><Text style={{ fontSize: 20, color: C.mut }}>✕</Text></Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
            {commentsFor ? (
              <Comments target="video" id={commentsFor.id} onAdded={() => update({ ...commentsFor, comment_count: commentsFor.comment_count + 1 })} />
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function Short({ video, height, active, onLike, onComments }: { video: Video; height: number; active: boolean; onLike: () => void; onComments: () => void }) {
  const insets = useSafeAreaInsets();
  const [paused, setPaused] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const [a, b] = gradientColors(video.poster_gradient);

  useEffect(() => {
    if (!active) {
      progress.setValue(0);
      setPaused(false);
      return;
    }
    if (paused) return;
    let stopped = false;
    const run = (from: number) => {
      progress.setValue(from);
      Animated.timing(progress, { toValue: 1, duration: (1 - from) * Math.max(video.duration_sec, 5) * 1000, easing: Easing.linear, useNativeDriver: false }).start(({ finished }) => {
        if (finished && !stopped) run(0);
      });
    };
    progress.stopAnimation((v) => run(v >= 1 ? 0 : v));
    return () => {
      stopped = true;
      progress.stopAnimation();
    };
  }, [active, paused, progress, video.duration_sec]);

  const share = () => Share.share({ message: `${video.title} — OquvAI` }).catch(() => {});

  return (
    <Pressable style={{ height }} onPress={() => setPaused((p) => !p)}>
      <LinearGradient colors={[a, b]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={s.center}>
        <Text style={s.bigSubject}>{video.subject}</Text>
        <Text style={s.grade}>{video.grade}</Text>
        {paused ? <View style={s.pause}><Text style={{ color: '#fff', fontSize: 34, marginLeft: 6 }}>▶</Text></View> : null}
      </View>

      <View style={[s.top, { paddingTop: insets.top + 8 }]}>
        <Text style={s.topTitle}>Shorts</Text>
      </View>

      <View style={s.side}>
        <View style={{ alignItems: 'center' }}>
          <Avatar user={video.author} size={46} />
        </View>
        <SideBtn label={count(video.like_count)} icon={video.liked ? '♥' : '♡'} color={video.liked ? '#F43F5E' : '#fff'} onPress={onLike} />
        <SideBtn label={count(video.comment_count)} icon="💬" onPress={onComments} />
        <SideBtn label="Ulashish" icon="↗" onPress={share} />
      </View>

      <View style={s.bottom}>
        <Text style={s.author} onPress={() => router.push(`/user/${video.author.username}`)}>@{video.author.username} · {video.author.full_name}</Text>
        <Text style={s.caption} numberOfLines={3}>{video.title}</Text>
        {video.tags.length ? <Text style={s.tags}>{video.tags.map((t) => '#' + t).join(' ')}</Text> : null}
        <Text style={s.views}>{count(video.views)} marta ko'rildi</Text>
      </View>

      <View style={s.track}>
        <Animated.View style={[s.bar, { width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
      </View>
    </Pressable>
  );
}

function SideBtn({ icon, label, onPress, color = '#fff' }: { icon: string; label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable onPress={onPress} style={{ alignItems: 'center' }} hitSlop={6} accessibilityLabel={label}>
      <Text style={{ fontSize: 30, color }}>{icon}</Text>
      <Text style={s.sideLabel}>{label}</Text>
    </Pressable>
  );
}

const shadow = { textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } };
const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  bigSubject: { color: 'rgba(255,255,255,0.9)', fontSize: 34, fontWeight: '800', textAlign: 'center' },
  grade: { color: 'rgba(255,255,255,0.75)', fontSize: 16, marginTop: 6 },
  pause: { position: 'absolute', width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  top: { position: 'absolute', top: 0, left: 16, right: 16 },
  topTitle: { color: '#fff', fontSize: 20, fontWeight: '800', ...shadow },
  side: { position: 'absolute', right: 12, bottom: 110, gap: 20, alignItems: 'center' },
  sideLabel: { color: '#fff', fontSize: 12, fontWeight: '600', marginTop: 2, ...shadow },
  bottom: { position: 'absolute', left: 16, right: 88, bottom: 24, gap: 6 },
  author: { color: '#fff', fontWeight: '700', fontSize: 15, ...shadow },
  caption: { color: '#fff', fontSize: 15, lineHeight: 21, ...shadow },
  tags: { color: '#DBEAFE', fontSize: 14, ...shadow },
  views: { color: 'rgba(255,255,255,0.8)', fontSize: 12, ...shadow },
  track: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: 'rgba(255,255,255,0.25)' },
  bar: { height: 3, backgroundColor: '#fff' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { maxHeight: '70%', minHeight: '50%', backgroundColor: C.card, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: C.line },
});
