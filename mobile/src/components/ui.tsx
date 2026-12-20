import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ComponentProps, ReactNode, useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, PressableProps, ScrollView, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import type { UserBrief } from '@/api';
import { duration, gradientColors, initials } from '@/lib/format';
import { C, EASE_IN_OUT, R } from '@/theme';

export type IconName = ComponentProps<typeof Feather>['name'];
export const Icon = ({ name, size = 18, color = C.text2 }: { name: IconName; size?: number; color?: string }) => <Feather name={name} size={size} color={color} />;

/** Selection haptic — faqat qurilmada; vebda jim. */
export const tick = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };
export const tap = () => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };

/**
 * Bosilganda kichrayadigan element: 0.97 scale, 120ms ease-out (CSS transition, UI oqimida).
 * Bosish boshlanishida javob beradi, qo'yib yuborganda amal bajariladi.
 */
export function PressableScale({ children, style, scale = 0.97, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; scale?: number; children: ReactNode }) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      {...rest}
      onPressIn={(e) => { setPressed(true); rest.onPressIn?.(e); }}
      onPressOut={(e) => { setPressed(false); rest.onPressOut?.(e); }}
      pressRetentionOffset={16}>
      <Animated.View style={[pressBase, style, pressed && { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Avatar({ user, size = 40, link = true }: { user: Pick<UserBrief, 'full_name' | 'avatar_color' | 'username'>; size?: number; link?: boolean }) {
  const body = (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: user.avatar_color || C.accent, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,0.08)' }}>
      <Text style={{ color: '#fff', fontWeight: '600', fontSize: Math.round(size * 0.38) }}>{initials(user.full_name)}</Text>
    </View>
  );
  if (!link) return body;
  return (
    <PressableScale scale={0.95} accessibilityRole="button" accessibilityLabel={`${user.full_name} profili`} onPress={() => router.push(`/user/${user.username}`)} hitSlop={6}>
      {body}
    </PressableScale>
  );
}

export function Chips({ items, value, onChange, style, dark }: { items: string[]; value: string; onChange: (v: string) => void; style?: ViewStyle; dark?: boolean }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[{ gap: 6, paddingHorizontal: 16, paddingVertical: 8 }, style]}>
      {items.map((it) => {
        const on = it === value;
        return (
          <PressableScale key={it} scale={0.96} onPress={() => { if (!on) { tick(); onChange(it); } }} accessibilityState={{ selected: on }}
            style={[s.chip, dark && s.chipDark, on && (dark ? s.chipDarkOn : s.chipOn)]}>
            <Text style={[s.chipText, dark && { color: 'rgba(255,255,255,0.85)' }, on && { color: dark ? '#000' : '#fff' }]}>{it}</Text>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

/** Segmentli boshqaruv: faol "pill" o'lchanadi va transform bilan siljiydi (ease-in-out, 250ms). */
export function Segmented<T extends string>({ items, value, onChange, style }: { items: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void; style?: ViewStyle }) {
  const [layouts, setLayouts] = useState<Record<string, { x: number; width: number }>>({});
  const x = useSharedValue(0);
  const w = useSharedValue(0);
  const [placed, setPlaced] = useState(false);

  useEffect(() => {
    const l = layouts[value];
    if (!l) return;
    if (!placed) { x.set(l.x); w.set(l.width); setPlaced(true); return; }
    x.set(withTiming(l.x, { duration: 250, easing: EASE_IN_OUT }));
    w.set(withTiming(l.width, { duration: 250, easing: EASE_IN_OUT }));
  }, [value, layouts]); // eslint-disable-line react-hooks/exhaustive-deps

  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }], width: w.get() }));

  return (
    <View style={[s.seg, style]}>
      <Animated.View style={[s.segPill, pill, !placed && { opacity: 0 }]} />
      {items.map(([k, l]) => (
        <Pressable key={k} style={s.segBtn} accessibilityRole="tab" accessibilityState={{ selected: k === value }}
          onPress={() => { if (k !== value) { tick(); onChange(k); } }}
          onLayout={(e) => { const { x: lx, width } = e.nativeEvent.layout; setLayouts((p) => ({ ...p, [k]: { x: lx, width } })); }}>
          <Text style={[s.segText, k === value && { color: C.text }]}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}

type BtnKind = 'primary' | 'secondary' | 'ghost' | 'accent';
export function Button({ title, onPress, ghost, kind, disabled, style, small, icon }: { title: string; onPress: () => void; ghost?: boolean; kind?: BtnKind; disabled?: boolean; style?: ViewStyle; small?: boolean; icon?: IconName }) {
  const k: BtnKind = kind ?? (ghost ? 'secondary' : 'primary');
  const fg = k === 'primary' || k === 'accent' ? '#fff' : k === 'ghost' ? C.text2 : C.text;
  return (
    <PressableScale onPress={onPress} disabled={disabled} accessibilityRole="button"
      style={[s.btn, small && s.btnSmall, k === 'secondary' && s.btnSecondary, k === 'ghost' && s.btnGhost, k === 'accent' && { backgroundColor: C.accent }, disabled && { opacity: 0.4 }, style]}>
      {icon ? <Icon name={icon} size={small ? 15 : 17} color={fg} /> : null}
      <Text style={[s.btnText, { color: fg }, small && { fontSize: 13 }]}>{title}</Text>
    </PressableScale>
  );
}

export function Poster({ gradient, label, dur, style, rounded = true, playSize = 28, center }: { gradient: string; label?: string; dur?: number; big?: string; style?: ViewStyle; rounded?: boolean; playSize?: number; center?: boolean }) {
  const [a, b] = gradientColors(gradient);
  return (
    <LinearGradient colors={[a, b]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ aspectRatio: 16 / 9, borderRadius: rounded ? R : 0, overflow: 'hidden', justifyContent: 'center', alignItems: 'center', gap: 12 }, style]}>
      <LinearGradient colors={['transparent', 'rgba(0,0,0,0.35)']} start={{ x: 0, y: 0.5 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
      {center && playSize ? <View style={[s.play, { width: playSize, height: playSize, borderRadius: playSize / 2 }]}><Feather name="play" size={playSize * 0.42} color="#fff" style={{ marginLeft: 2 }} /></View> : null}
      {label ? <Text style={[s.posterLabel, center && { fontSize: 26 }]} numberOfLines={2}>{label}</Text> : null}
      {!center && playSize ? <View style={[s.play, s.playCorner, { width: playSize, height: playSize, borderRadius: playSize / 2 }]}><Feather name="play" size={playSize * 0.42} color="#fff" style={{ marginLeft: 1 }} /></View> : null}
      {dur ? <Text style={s.dur}>{duration(dur)}</Text> : null}
    </LinearGradient>
  );
}

export function Loading({ dark }: { dark?: boolean }) {
  return <View style={s.center}><ActivityIndicator color={dark ? '#fff' : C.text3} /></View>;
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={s.center}>
      <View style={s.emptyIcon}><Icon name="wifi-off" size={20} color={C.text3} /></View>
      <Text style={{ color: C.text2, marginBottom: 14, textAlign: 'center' }}>{message}</Text>
      {onRetry ? <Button title="Qayta urinish" onPress={onRetry} kind="secondary" small /> : null}
    </View>
  );
}

export function Empty({ children, icon = 'inbox', title }: { children?: ReactNode; icon?: IconName; title?: string }) {
  return (
    <View style={[s.center, { paddingVertical: 48 }]}>
      <View style={s.emptyIcon}><Icon name={icon} size={20} color={C.text3} /></View>
      {title ? <Text style={[T.name, { marginBottom: 4 }]}>{title}</Text> : null}
      {children ? <Text style={{ color: C.text2, textAlign: 'center', fontSize: 14 }}>{children}</Text> : null}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

/** Logo endi A ning Wordmark'i (B'dagi nom saqlangan). */
export function Logo() {
  return <Wordmark size={18} />;
}
export function LogoB() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <LinearGradient colors={['#4D6FE8', '#2F4FC7']} style={s.logoMark}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>O</Text></LinearGradient>
      <Text style={{ fontSize: 17, fontWeight: '600', color: C.text, letterSpacing: -0.3 }}>Oquv<Text style={{ color: C.accentText }}>AI</Text></Text>
    </View>
  );
}

// Reanimated 4 CSS transition — bosilish feedbacki UI oqimida ishlaydi
const pressBase = {
  transform: [{ scale: 1 }],
  transitionProperty: 'transform',
  transitionDuration: 120,
  transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
} as const;

export const T: Record<string, TextStyle> = {
  name: { fontWeight: '600', color: C.text, fontSize: 15 },
  mut: { color: C.text3, fontSize: 13, fontVariant: ['tabular-nums'] },
  body: { color: C.text, fontSize: 15, lineHeight: 23 },
  h1: { color: C.text, fontSize: 24, fontWeight: '700', letterSpacing: -0.5, lineHeight: 29 },
  h2: { color: C.text, fontSize: 16, fontWeight: '600', letterSpacing: -0.2 },
  label: { color: C.text2, fontSize: 13, fontWeight: '600' },
};

const s = StyleSheet.create({
  chip: { height: 32, justifyContent: 'center', paddingHorizontal: 13, borderRadius: 999, backgroundColor: C.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: C.hairlineStrong },
  chipOn: { backgroundColor: C.text, borderColor: C.text },
  chipDark: { backgroundColor: 'rgba(255,255,255,0.14)', borderColor: 'transparent' },
  chipDarkOn: { backgroundColor: '#fff' },
  chipText: { color: C.text2, fontSize: 13, fontWeight: '500' },
  seg: { flexDirection: 'row', padding: 3, borderRadius: 10, backgroundColor: C.surface2 },
  segPill: { position: 'absolute', top: 3, bottom: 3, left: 0, borderRadius: 7, backgroundColor: C.surface, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  segBtn: { flex: 1, height: 32, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  segText: { fontSize: 13, fontWeight: '600', color: C.text3 },
  btn: { flexDirection: 'row', gap: 6, backgroundColor: C.text, borderRadius: 12, paddingHorizontal: 18, height: 46, alignItems: 'center', justifyContent: 'center' },
  btnSmall: { height: 34, paddingHorizontal: 13, borderRadius: 9 },
  btnSecondary: { backgroundColor: C.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,0.18)' },
  btnGhost: { backgroundColor: 'transparent' },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  play: { backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  playCorner: { position: 'absolute', left: 10, bottom: 10 },
  posterLabel: { color: '#fff', fontSize: 17, fontWeight: '700', letterSpacing: -0.3, textAlign: 'center', paddingHorizontal: 16, textShadowColor: 'rgba(0,0,0,0.25)', textShadowRadius: 10 },
  dur: { position: 'absolute', right: 8, bottom: 8, color: '#fff', fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'], backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  card: { backgroundColor: C.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: C.hairlineStrong, borderRadius: 16 },
  logoMark: { width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});

/** A ning logotipi: "Oquv" + kichik gradient "AI" pill (egasi tanlagan). */
export function Wordmark({ size = 22 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }} accessibilityRole="header" accessibilityLabel="OquvAI">
      <Text style={{ fontSize: size, fontWeight: '700', color: C.text, letterSpacing: -0.5 }}>Oquv</Text>
      <LinearGradient colors={['#5b7ff0', '#7a5cf0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 999, paddingHorizontal: size * 0.3, paddingVertical: size * 0.06 }}>
        <Text style={{ fontSize: size * 0.68, fontWeight: '700', color: '#fff', letterSpacing: 0.2 }}>AI</Text>
      </LinearGradient>
    </View>
  );
}

/** Sokin fon (B): iliq oq, orblarsiz. A ekranlari uchun nom saqlangan. */
export function Backdrop() {
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: C.bg }]} />;
}
