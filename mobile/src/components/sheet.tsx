import { ReactNode, useEffect } from 'react';
import { Dimensions, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, Extrapolation, interpolate, ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { C } from '@/theme';

import { Icon, tap } from './ui';

const H = Dimensions.get('window').height * 0.75;

// Barmoq to'xtasa qayerga borardi (Apple'ning eksponensial so'nish formulasi)
function project(velocity: number, rate = 0.998) {
  'worklet';
  return ((velocity / 1000) * rate) / (1 - rate);
}
// Chegaradan o'tganda qarshilik
function rubberband(over: number, dim: number, c = 0.55) {
  'worklet';
  return (over * dim * c) / (dim + c * Math.abs(over));
}

/**
 * Pastdan chiqadigan, sudrab yopiladigan panel.
 * Tezlik (flick) qaror qiladi, masofa emas; tezlik prujinaga uzatiladi — barmoq va animatsiya orasida chok yo'q.
 */
export function Sheet({ open, onClose, title, children, dark }: { open: boolean; onClose: () => void; title: string; children: ReactNode; dark?: boolean }) {
  const y = useSharedValue(H);
  const ctx = useSharedValue(0);

  useEffect(() => {
    if (open) y.set(withSpring(0, { duration: 350, dampingRatio: 1, reduceMotion: ReduceMotion.System }));
  }, [open, y]);

  const close = () => {
    y.set(withSpring(H, { duration: 300, dampingRatio: 1, overshootClamping: true, reduceMotion: ReduceMotion.System }, (f) => { if (f) scheduleOnRN(onClose); }));
  };

  const pan = usePanGesture({
    activeOffsetY: [-10, 10],
    onActivate: () => { cancelAnimation(y); ctx.set(y.get()); },
    onUpdate: (e) => { const n = ctx.get() + e.translationY; y.set(n >= 0 ? n : rubberband(n, H)); },
    onDeactivate: (e) => {
      const projected = y.get() + project(e.velocityY);
      if (projected > H * 0.4) {
        y.set(withSpring(H, { duration: 300, dampingRatio: 1, velocity: e.velocityY, overshootClamping: true }, (f) => { if (f) scheduleOnRN(onClose); }));
      } else {
        y.set(withSpring(0, { duration: 300, dampingRatio: 0.8, velocity: e.velocityY }));
        scheduleOnRN(tap);
      }
    },
  });

  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  const backdrop = useAnimatedStyle(() => ({ opacity: interpolate(y.get(), [0, H], [1, 0], Extrapolation.CLAMP) }));

  const bg = dark ? '#1C1C1B' : C.surface;
  const fg = dark ? '#EDEDEC' : C.text;

  return (
    <Modal visible={open} transparent animationType="none" onRequestClose={close} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, s.backdrop, backdrop]}>
        <Pressable style={{ flex: 1 }} onPress={close} accessibilityLabel="Yopish" />
      </Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.wrap} pointerEvents="box-none">
        <Animated.View style={[s.sheet, { backgroundColor: bg }, sheet]}>
          <GestureDetector gesture={pan}>
            <View>
              <View style={[s.handle, dark && { backgroundColor: '#3A3A38' }]} />
              <View style={s.head}>
                <Text style={{ fontWeight: '600', fontSize: 16, color: fg }}>{title}</Text>
                <Pressable onPress={close} hitSlop={12} accessibilityLabel="Yopish" style={[s.x, dark && { backgroundColor: '#2A2A29' }]}><Icon name="x" size={16} color={dark ? '#B5B3AD' : C.text2} /></Pressable>
              </View>
            </View>
          </GestureDetector>
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0,0,0,0.4)' },
  wrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: { height: H, borderTopLeftRadius: 20, borderTopRightRadius: 20, overflow: 'hidden' },
  handle: { width: 36, height: 5, borderRadius: 3, backgroundColor: C.surface3, alignSelf: 'center', marginTop: 8 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  x: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
});
