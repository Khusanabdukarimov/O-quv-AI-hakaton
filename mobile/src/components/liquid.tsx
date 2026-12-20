import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { C } from '@/theme';

import { ND, reduceMotion } from './motion';

/**
 * The liquid pill (owner's liquid-motion rules, adapted to RN Animated with the native driver):
 * press → the flat pill lifts into a clear glass drop (+20 px along, +14 across, spring k560 c36) and starts travelling
 * at once (k300 c27), stretching with distance; release → it lands and sinks flat (k180 c20). Only transform/opacity move,
 * so it never waits on the JS thread once started.
 */
const SPRING = {
  travel: { stiffness: 300, damping: 27, mass: 1 },
  up: { stiffness: 560, damping: 36, mass: 1 },
  down: { stiffness: 180, damping: 20, mass: 1 },
  jelly: { stiffness: 620, damping: 27, mass: 1 },
};
const HOLD_MS = 170;

export function LiquidTrack({
  count,
  index,
  onSelect,
  renderItem,
  dark,
  height = 36,
  pad = 3,
  style,
  onPressItem,
}: {
  count: number;
  index: number;
  onSelect: (i: number) => void;
  renderItem: (i: number, active: boolean) => ReactNode;
  dark?: boolean;
  height?: number;
  pad?: number;
  style?: StyleProp<ViewStyle>;
  onPressItem?: (i: number) => void;
}) {
  const [w, setW] = useState(0);
  const itemW = w > 0 ? (w - pad * 2) / count : 0;
  const x = useRef(new Animated.Value(0)).current;
  const lift = useRef(new Animated.Value(0)).current;
  const stretch = useRef(new Animated.Value(0)).current;
  const mags = useRef(Array.from({ length: count }, () => new Animated.Value(1))).current;
  const target = useRef(index);
  const pressT = useRef(0);
  const pressed = useRef(false);
  const ready = useRef(false);

  const go = (i: number, withLift: boolean) => {
    if (!itemW) return;
    const from = target.current;
    target.current = i;
    const to = i * itemW;
    if (reduceMotion() || !ready.current) {
      x.setValue(to);
      ready.current = true;
      return;
    }
    Animated.spring(x, { toValue: to, useNativeDriver: ND, ...SPRING.travel }).start();
    const d = Math.abs(i - from);
    if (d > 0) {
      const s = Math.min(0.36, (withLift ? 0.16 : 0.08) * d);
      Animated.sequence([
        Animated.timing(stretch, { toValue: s, duration: 90, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
        Animated.spring(stretch, { toValue: 0, useNativeDriver: ND, ...SPRING.jelly }),
      ]).start();
    }
  };

  useEffect(() => {
    if (itemW && target.current !== index) go(index, false);
    else if (itemW) { x.setValue(index * itemW); ready.current = true; target.current = index; }
  }, [index, itemW]); // eslint-disable-line react-hooks/exhaustive-deps

  const pressIn = (i: number) => {
    pressT.current = Date.now();
    pressed.current = false;
    if (!reduceMotion()) {
      Animated.spring(lift, { toValue: 1, useNativeDriver: ND, ...SPRING.up }).start();
      Animated.spring(mags[i], { toValue: 1.075, useNativeDriver: ND, ...SPRING.up }).start();
    }
    go(i, true);
    onPressItem?.(i);
  };
  const pressOut = (i: number) => {
    const wait = Math.max(0, HOLD_MS - (Date.now() - pressT.current));
    setTimeout(() => {
      Animated.spring(lift, { toValue: 0, useNativeDriver: ND, ...SPRING.down }).start();
      Animated.spring(mags[i], { toValue: 1, useNativeDriver: ND, ...SPRING.down }).start();
      if (!pressed.current && target.current !== index) go(index, false);
    }, wait);
  };

  const growX = itemW ? 20 / itemW : 0;
  const growY = 14 / height;
  const sx = Animated.multiply(Animated.add(1, Animated.multiply(lift, growX)), Animated.add(1, stretch));
  const sy = Animated.add(Animated.add(1, Animated.multiply(lift, growY)), Animated.multiply(stretch, -0.42));
  const glass = lift.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1] });

  return (
    <View
      style={[{ height: height + pad * 2, padding: pad, borderRadius: 999, flexDirection: 'row' }, style]}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {itemW ? (
        <>
          <Animated.View
            pointerEvents="none"
            style={[
              st.pill,
              dark ? st.flatDark : st.flat,
              { width: itemW, height, left: pad, top: pad, transform: [{ translateX: x }], opacity: Animated.subtract(1, glass) },
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              st.pill,
              dark ? st.dropDark : st.drop,
              { width: itemW, height, left: pad, top: pad, opacity: glass, transform: [{ translateX: x }, { scaleX: sx }, { scaleY: sy }] },
            ]}
          />
        </>
      ) : null}
      {Array.from({ length: count }).map((_, i) => (
        <Pressable
          key={i}
          style={{ flex: 1, height, alignItems: 'center', justifyContent: 'center' }}
          onPressIn={() => pressIn(i)}
          onPressOut={() => pressOut(i)}
          onPress={() => { pressed.current = true; onSelect(i); }}
          accessibilityRole="tab"
          accessibilityState={{ selected: i === index }}>
          <Animated.View style={{ alignItems: 'center', transform: [{ scale: mags[i] }] }}>{renderItem(i, i === index)}</Animated.View>
        </Pressable>
      ))}
    </View>
  );
}

const web = (s: object) => (Platform.OS === 'web' ? s : {});
const st = StyleSheet.create({
  pill: { position: 'absolute', borderRadius: 999 },
  flat: {
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(28,36,64,0.10)',
    ...Platform.select({
      ios: { shadowColor: '#1c2440', shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 1 },
    }),
    ...web({ boxShadow: '0 0 0 0.5px rgba(28,36,64,0.12), inset 0 1px 0 #fff, 0 1px 2px rgba(28,36,64,0.10), 0 3px 10px -4px rgba(28,36,64,0.18)' }),
  },
  drop: {
    backgroundColor: 'rgba(255,255,255,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.95)',
    ...Platform.select({
      ios: { shadowColor: '#141a3c', shadowOpacity: 0.22, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } },
      android: { elevation: 4 },
    }),
    ...web({ boxShadow: '0 9px 16px -8px rgba(20,26,60,0.34), 0 3px 7px -2px rgba(20,26,60,0.14), inset 0 1.5px 1px rgba(255,255,255,1), inset 0 -6px 9px -5px rgba(126,170,255,0.5)' }),
  },
  flatDark: { backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.28)' },
  dropDark: { backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' },
});

export const segTrack: ViewStyle = { backgroundColor: C.track };
