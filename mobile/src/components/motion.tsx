import { ReactNode, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';

/** Native driver everywhere it exists (transform / opacity only). */
export const ND = Platform.OS !== 'web';

let reduced = false;
AccessibilityInfo.isReduceMotionEnabled?.().then((v) => (reduced = v)).catch(() => {});
AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v) => (reduced = v));
export const reduceMotion = () => reduced;

export function useReduceMotion() {
  const [r, setR] = useState(reduced);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled?.().then(setR).catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setR);
    return () => sub?.remove?.();
  }, []);
  return r;
}

/** Pressable that springs down to `scale` while pressed. */
export function Tap({ children, style, scale = 0.96, onPressIn, onPressOut, ...rest }: Omit<PressableProps, 'style'> & { children: ReactNode; style?: StyleProp<ViewStyle>; scale?: number }) {
  const v = useRef(new Animated.Value(1)).current;
  const to = (x: number) => {
    if (reduced) return v.setValue(1);
    Animated.spring(v, { toValue: x, useNativeDriver: ND, stiffness: 520, damping: 32, mass: 1 }).start();
  };
  return (
    <Pressable
      {...rest}
      onPressIn={(e) => { to(scale); onPressIn?.(e); }}
      onPressOut={(e) => { to(1); onPressOut?.(e); }}>
      <Animated.View style={[style, { transform: [{ scale: v }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Fade + rise in once on mount (first screenful only). */
export function Appear({ children, index = 0, style }: { children: ReactNode; index?: number; style?: StyleProp<ViewStyle> }) {
  const skip = reduced || index > 7;
  const v = useRef(new Animated.Value(skip ? 1 : 0)).current;
  useEffect(() => {
    if (skip) return;
    Animated.timing(v, { toValue: 1, duration: 320, delay: index * 45, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** Calm pulsing placeholder block. */
export function Skel({ style }: { style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: ND }),
        Animated.timing(v, { toValue: 0.55, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: ND }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return <Animated.View style={[{ backgroundColor: 'rgba(28,32,60,0.07)', borderRadius: 8 }, style, { opacity: v }]} />;
}

/** Scale pop whenever `on` turns true (like heart). */
export function Pop({ on, children }: { on: boolean; children: ReactNode }) {
  const v = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!on || reduced) return;
    v.setValue(0.7);
    Animated.spring(v, { toValue: 1, useNativeDriver: ND, stiffness: 420, damping: 12, mass: 1 }).start();
  }, [on, v]);
  return <Animated.View style={{ transform: [{ scale: v }] }}>{children}</Animated.View>;
}
