import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';

import type { UserBrief } from '@/api';
import { duration, gradientColors, initials } from '@/lib/format';
import { C, R } from '@/theme';

export function Avatar({ user, size = 40, link = true }: { user: Pick<UserBrief, 'full_name' | 'avatar_color' | 'username'>; size?: number; link?: boolean }) {
  const body = (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: user.avatar_color || C.pri, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.38 }}>{initials(user.full_name)}</Text>
    </View>
  );
  if (!link) return body;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${user.full_name} profili`} onPress={() => router.push(`/user/${user.username}`)} hitSlop={4}>
      {body}
    </Pressable>
  );
}

export function Chips({ items, value, onChange, style }: { items: string[]; value: string; onChange: (v: string) => void; style?: ViewStyle }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[{ gap: 8, paddingHorizontal: 16, paddingVertical: 10 }, style]}>
      {items.map((it) => {
        const on = it === value;
        return (
          <Pressable key={it} onPress={() => onChange(it)} style={[s.chip, on && s.chipOn]} accessibilityState={{ selected: on }}>
            <Text style={[s.chipText, on && { color: '#fff' }]}>{it}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Button({ title, onPress, ghost, disabled, style, small }: { title: string; onPress: () => void; ghost?: boolean; disabled?: boolean; style?: ViewStyle; small?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [s.btn, small && s.btnSmall, ghost && s.btnGhost, pressed && !ghost && { backgroundColor: C.priDark }, disabled && { opacity: 0.45 }, style]}>
      <Text style={[s.btnText, ghost && { color: C.ink }, small && { fontSize: 14 }]}>{title}</Text>
    </Pressable>
  );
}

export function Poster({ gradient, label, dur, big, style, rounded = true, playSize = 44 }: { gradient: string; label?: string; dur?: number; big?: string; style?: ViewStyle; rounded?: boolean; playSize?: number }) {
  const [a, b] = gradientColors(gradient);
  return (
    <LinearGradient colors={[a, b]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ aspectRatio: 16 / 9, borderRadius: rounded ? R : 0, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' }, style]}>
      {big ? <Text style={s.big} numberOfLines={1}>{big}</Text> : null}
      <View style={[s.play, { width: playSize, height: playSize, borderRadius: playSize / 2 }]}>
        <Text style={{ color: '#fff', fontSize: playSize * 0.42, marginLeft: 3 }}>▶</Text>
      </View>
      {label ? <Text style={s.posterLabel} numberOfLines={1}>{label}</Text> : null}
      {dur ? <Text style={s.dur}>{duration(dur)}</Text> : null}
    </LinearGradient>
  );
}

export function Loading() {
  return <View style={s.center}><ActivityIndicator color={C.pri} /></View>;
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={s.center}>
      <Text style={{ color: C.mut, marginBottom: 12, textAlign: 'center' }}>{message}</Text>
      {onRetry ? <Button title="Qayta urinish" onPress={onRetry} ghost small /> : null}
    </View>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <Text style={{ color: C.mut, textAlign: 'center', padding: 32 }}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export const T: Record<string, TextStyle> = {
  name: { fontWeight: '700', color: C.ink, fontSize: 15 },
  mut: { color: C.mut, fontSize: 13 },
  body: { color: C.ink, fontSize: 15, lineHeight: 22 },
  h1: { color: C.ink, fontSize: 20, fontWeight: '700' },
  h2: { color: C.ink, fontSize: 16, fontWeight: '700' },
};

const s = StyleSheet.create({
  chip: { borderWidth: 1, borderColor: C.line, backgroundColor: C.card, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  chipOn: { backgroundColor: C.pri, borderColor: C.pri },
  chipText: { color: C.ink, fontSize: 14 },
  btn: { backgroundColor: C.pri, borderRadius: 999, paddingHorizontal: 18, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  btnSmall: { minHeight: 36, paddingHorizontal: 14 },
  btnGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.line },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  big: { position: 'absolute', color: 'rgba(255,255,255,0.22)', fontSize: 64, fontWeight: '800' },
  play: { backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  posterLabel: { position: 'absolute', left: 10, top: 8, color: '#fff', fontSize: 12, fontWeight: '600', backgroundColor: 'rgba(0,0,0,0.25)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  dur: { position: 'absolute', right: 8, bottom: 8, color: '#fff', fontSize: 12, fontWeight: '600', backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, overflow: 'hidden' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R },
});
