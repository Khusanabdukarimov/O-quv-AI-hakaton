import { ReactNode } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';

import type { AiSource } from '@/api/ai';
import { C, glassCard } from '@/theme';
import { Chips, Icon } from '@/components/ui';

/** "Namuna javob — AI kaliti ulanmagan" yoki "Gemini". */
export function SourceBadge({ source, style }: { source: AiSource; style?: ViewStyle }) {
  const live = source === 'gemini';
  return (
    <View style={[s.badge, live ? s.badgeLive : s.badgeSample, style]}>
      <Icon name={live ? 'zap' : 'info'} size={12} color={live ? C.accentText : C.warnText} />
      <Text style={[s.badgeText, { color: live ? C.accentText : C.warnText }]}>{live ? 'Gemini' : 'Namuna javob — AI kaliti ulanmagan'}</Text>
    </View>
  );
}

export function GlassCard({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[glassCard, s.card, style]}>{children}</View>;
}

export function Field({ label, ...rest }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor={C.text3} style={s.input} {...rest} />
    </View>
  );
}

export const GRADES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];

export function GradePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>Sinf</Text>
      <Chips items={GRADES.map((g) => `${g}-sinf`)} value={`${value}-sinf`} onChange={(v) => onChange(v.replace('-sinf', ''))} />
    </View>
  );
}

export function SubjectPicker({ items, value, onChange }: { items: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>Fan</Text>
      <Chips items={items} value={value} onChange={onChange} />
    </View>
  );
}

export const aiStyles = StyleSheet.create({
  h: { color: C.text, fontSize: 17, fontWeight: '700', letterSpacing: -0.3 },
  body: { color: C.text, fontSize: 15, lineHeight: 22 },
  mut: { color: C.text2, fontSize: 14, lineHeight: 20 },
  small: { color: C.text3, fontSize: 12, fontWeight: '600', letterSpacing: 0.2, textTransform: 'uppercase' },
});

const s = StyleSheet.create({
  badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, height: 24, borderRadius: 999 },
  badgeLive: { backgroundColor: C.accentSoft },
  badgeSample: { backgroundColor: C.warnBg },
  badgeText: { fontSize: 12, fontWeight: '600' },
  card: { padding: 16, gap: 10 },
  label: { color: C.text2, fontSize: 13, fontWeight: '600' },
  input: { minHeight: 46, borderRadius: 12, paddingHorizontal: 14, fontSize: 15, color: C.text, backgroundColor: C.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: C.hairlineStrong },
});
