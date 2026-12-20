import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { BottomTabBarHeightContext } from 'expo-router/tabs';
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { api, Video } from '@/api';
import { useAuth } from '@/auth';
import { Comments } from '@/components/comments';
import { Sheet } from '@/components/sheet';
import { Avatar, Chips, ErrorBox, Icon, IconName, Loading, PressableScale, tap } from '@/components/ui';
import { count, gradientColors } from '@/lib/format';
import { useLoad } from '@/lib/use-load';
import { C, EASE_OUT, glassCard, SUBJECTS } from '@/theme';

export default function ShortsScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const tabH = useContext(BottomTabBarHeightContext) ?? 0;
  const [subject, setSubject] = useState('Hammasi');
  const { data, setData, error, reload } = useLoad(() => api.videos({ kind: 'short', subject: subject === 'Hammasi' ? undefined : subject }), [user?.username, subject]);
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
    if (on) tap();
    update({ ...v, liked: on, like_count: v.like_count + (on ? 1 : -1) });
    try {
      const r = await api.likeVideo(v.id, on);
      update({ ...v, liked: r.liked, like_count: r.like_count });
    } catch {
      update(v);
    }
  };
  const closeSheet = useCallback(() => setCommentsFor(null), []);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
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
            <Short video={item} height={h} bottomInset={tabH} active={item.id === active} onLike={() => like(item)} onComments={() => setCommentsFor(item)} />
          )}
        />
      )}
      <View style={[s.topChips, { paddingTop: insets.top + 4 }]} pointerEvents="box-none">
        <Chips items={['Hammasi', ...SUBJECTS.slice(0, 5)]} value={subject} onChange={setSubject} />
      </View>
      <Sheet open={!!commentsFor} onClose={closeSheet} title={commentsFor ? `Izohlar · ${commentsFor.comment_count}` : 'Izohlar'}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4 }} keyboardShouldPersistTaps="handled">
          {commentsFor ? (
            <Comments target="video" id={commentsFor.id} onAdded={() => { const n = { ...commentsFor, comment_count: commentsFor.comment_count + 1 }; update(n); setCommentsFor(n); }} />
          ) : null}
        </ScrollView>
      </Sheet>
    </View>
  );
}

function Short({ video, height, bottomInset, active, onLike, onComments }: { video: Video; height: number; bottomInset: number; active: boolean; onLike: () => void; onComments: () => void }) {
  const [paused, setPaused] = useState(false);
  const progress = useSharedValue(0);
  const [a, b] = gradientColors(video.poster_gradient);
  const D = Math.max(video.duration_sec, 5) * 1000;

  // Doimiy harakat — linear. Pauzada joyida to'xtaydi, davom etganda shu joydan.
  const run = useCallback((from: number) => {
    progress.set(from);
    progress.set(withTiming(1, { duration: (1 - from) * D, easing: Easing.linear }, (f) => { if (f) scheduleOnRN(run, 0); }));
  }, [D, progress]);

  useEffect(() => {
    if (!active) { cancelAnimation(progress); progress.set(0); setPaused(false); return; }
    if (paused) { cancelAnimation(progress); return; }
    run(progress.get() >= 1 ? 0 : progress.get());
    return () => cancelAnimation(progress);
  }, [active, paused, run, progress]);

  // Pauza belgisi: 0.9 → 1 + opacity, 180ms ease-out (hech qachon scale(0) dan emas)
  const pv = useSharedValue(0);
  useEffect(() => { pv.set(withTiming(paused ? 1 : 0, { duration: 180, easing: EASE_OUT })); }, [paused, pv]);
  const pauseStyle = useAnimatedStyle(() => ({ opacity: pv.get(), transform: [{ scale: 0.9 + pv.get() * 0.1 }] }));
  const bar = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.get() }] }));
  const share = () => Share.share({ message: `${video.title} — OquvAI` }).catch(() => {});

  return (
    <Pressable style={{ height }} onPress={() => setPaused((p) => !p)}>
      {/* Yorug' Shorts: oq asos ustida videoning ranglari yumshoq pastel bo'lib */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: C.surface }]} />
      <LinearGradient colors={[a, b]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { opacity: 0.2 }]} />
      <LinearGradient colors={['rgba(250,250,249,0.85)', 'rgba(250,250,249,0)', 'rgba(250,250,249,0)', 'rgba(250,250,249,0.96)']} locations={[0, 0.18, 0.5, 1]} style={StyleSheet.absoluteFill} />
      <View style={s.center}>
        <Text style={s.bigSubject}>{video.subject}</Text>
        {video.grade ? <Text style={s.grade}>{video.grade}</Text> : null}
        <Animated.View style={[s.pause, pauseStyle]} pointerEvents="none">
          <Icon name="play" size={30} color={C.text} />
        </Animated.View>
      </View>

      <View style={[s.side, { bottom: 28 + bottomInset }]}>
        <SideBtn label={count(video.like_count)} icon="heart" on={video.liked} onPress={onLike} />
        <SideBtn label={count(video.comment_count)} icon="message-circle" onPress={onComments} />
        <SideBtn label="Ulashish" icon="share" onPress={share} />
      </View>

      <View style={[s.bottom, { bottom: 24 + bottomInset }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Avatar user={video.author} size={30} />
          <Text style={s.author} onPress={() => router.push(`/user/${video.author.username}`)}>{video.author.full_name}</Text>
        </View>
        <Text style={s.caption} numberOfLines={3}>{video.title}</Text>
        <Text style={s.meta}>{video.tags.slice(0, 3).map((t) => '#' + t).join('  ')}{video.tags.length ? '  ·  ' : ''}{count(video.views)} ko'rish</Text>
      </View>

      <View style={[s.track, { bottom: bottomInset }]}>
        <Animated.View style={[s.bar, bar]} />
      </View>
    </Pressable>
  );
}


function SideBtn({ icon, label, onPress, on }: { icon: IconName; label: string; onPress: () => void; on?: boolean }) {
  return (
    <PressableScale scale={0.9} onPress={onPress} style={{ alignItems: 'center', gap: 4 }} hitSlop={6} accessibilityLabel={label} accessibilityState={{ selected: !!on }}>
      <View style={[s.ring, on && { backgroundColor: C.likeSoft }]}>
        <Icon name={icon} size={22} color={on ? C.like : C.text} />
      </View>
      <Text style={s.sideLabel}>{label}</Text>
    </PressableScale>
  );
}

const shadow = { textShadowColor: 'rgba(255,255,255,0.7)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 1 } };
const s = StyleSheet.create({
  topChips: { position: 'absolute', top: 0, left: 0, right: 0 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  bigSubject: { color: C.text, fontSize: 34, fontWeight: '700', letterSpacing: -1, textAlign: 'center', ...shadow },
  grade: { color: C.text2, fontSize: 15, marginTop: 6 },
  pause: { position: 'absolute', width: 72, height: 72, borderRadius: 36, ...glassCard, alignItems: 'center', justifyContent: 'center', paddingLeft: 4 },
  side: { position: 'absolute', right: 10, bottom: 28, gap: 16, alignItems: 'center' },
  ring: { ...glassCard, width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  sideLabel: { color: C.text, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'], ...shadow },
  bottom: { position: 'absolute', left: 16, right: 84, bottom: 24, gap: 8 },
  author: { color: C.text, fontWeight: '600', fontSize: 15, ...shadow },
  caption: { color: C.text, fontSize: 15, lineHeight: 21, fontWeight: '500', ...shadow },
  meta: { color: C.text2, fontSize: 13, ...shadow },
  track: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, backgroundColor: C.hairline },
  bar: { height: 2, backgroundColor: C.text, transformOrigin: 'left' },
});
