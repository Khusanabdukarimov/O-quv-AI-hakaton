import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { BottomTabBarHeightCallbackContext } from 'expo-router/tabs';
import { useContext } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { C } from '@/theme';

import { Icon, IconName } from './icons';
import { LiquidTrack } from './liquid';

const ICONS: Record<string, IconName> = { index: 'feed', shorts: 'shorts', videolar: 'videos', profil: 'profile' };
const BAR_H = 64;

/** Floating glass tab bar with the liquid pill. Light glass on every tab (Shorts too). */
export function GlassTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const setHeight = useContext(BottomTabBarHeightCallbackContext);
  const dark = false as boolean; // Shorts ham yorug' (egasining talabi)
  const bottom = Math.max(insets.bottom, 12);

  const select = (i: number) => {
    const route = state.routes[i];
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (i !== state.index && !event.defaultPrevented) navigateToTab(route.key);
  };

  return (
    <View
      pointerEvents="box-none"
      style={[st.wrap, { bottom }]}
      onLayout={(e) => setHeight?.(e.nativeEvent.layout.height + bottom)}>
      <View style={[st.bar, dark ? st.barDark : st.barLight]}>
        {Platform.OS === 'ios' ? (
          <BlurView intensity={dark ? 40 : 70} tint={dark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        ) : null}
        <View style={[st.edge, dark && { backgroundColor: 'rgba(255,255,255,0.18)' }]} />
        <LiquidTrack
          count={state.routes.length}
          index={state.index}
          dark={dark}
          height={BAR_H - 10}
          pad={5}
          onPressItem={() => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); }}
          onSelect={select}
          renderItem={(i, on) => {
            const route = state.routes[i];
            const label = descriptors[route.key].options.title ?? route.name;
            const col = dark ? (on ? '#fff' : 'rgba(255,255,255,0.62)') : on ? C.text : C.text3;
            return (
              <View style={{ alignItems: 'center', gap: 2 }} accessibilityLabel={label}>
                <Icon name={ICONS[route.name] ?? 'feed'} size={23} color={col} filled={on} inner={dark ? '#1d1d22' : '#fff'} stroke={1.7} />
                <Text style={[st.label, { color: col }, on && { fontWeight: '600' }]}>{label}</Text>
              </View>
            );
          }}
        />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16 },
  bar: {
    borderRadius: 999,
    overflow: Platform.OS === 'ios' ? 'hidden' : 'visible',
    borderWidth: StyleSheet.hairlineWidth,
    ...Platform.select({
      ios: { shadowColor: '#1c203c', shadowOpacity: 0.14, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
      android: { elevation: 6 },
      default: {},
    }),
  },
  barLight: {
    backgroundColor: Platform.OS === 'ios' ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.94)',
    borderColor: 'rgba(28,32,60,0.08)',
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(20px) saturate(180%)', boxShadow: '0 10px 30px -8px rgba(28,32,60,0.22), 0 2px 6px rgba(28,32,60,0.06), inset 0 1px 0 rgba(255,255,255,1)' } as object) : {}),
  },
  barDark: {
    backgroundColor: Platform.OS === 'ios' ? 'rgba(20,20,26,0.35)' : 'rgba(22,22,28,0.86)',
    borderColor: 'rgba(255,255,255,0.14)',
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(20px)', boxShadow: '0 10px 30px -8px rgba(0,0,0,0.5)' } as object) : {}),
  },
  edge: { position: 'absolute', top: 0, left: 28, right: 28, height: 1, backgroundColor: 'rgba(255,255,255,0.95)' },
  label: { fontSize: 10.5, letterSpacing: 0.1 },
});
