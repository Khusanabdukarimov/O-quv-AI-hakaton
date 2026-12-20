import { Platform, ViewStyle } from 'react-native';
import { Easing } from 'react-native-reanimated';

/**
 * OquvAI dizayn tizimi (vebdagi bilan bir xil) — Emil Kowalski tamoyillari:
 * neytral kulranglar, bitta aksent, chegaralar o'rniga yarim shaffof chiziqlar.
 */
export const C = {
  bg: '#FAFAF9',
  surface: '#FFFFFF',
  surface2: '#F4F4F3',
  surface3: '#EBEBEA',
  text: '#171717',
  text2: '#57534E',
  text3: '#8F8B87',
  accent: '#3E63DD',
  accentText: '#3451C4',
  accentSoft: 'rgba(62,99,221,0.10)',
  like: '#E5484D',
  likeSoft: 'rgba(229,72,77,0.10)',
  hairline: 'rgba(0,0,0,0.08)',
  hairlineStrong: 'rgba(0,0,0,0.13)',
  warnBg: '#FFF4D6',
  warnText: '#8A5A00',
  danger: '#DC3E42',

  // Eski nomlar (moslik uchun)
  card: '#FFFFFF',
  ink: '#171717',
  mut: '#8F8B87',
  pri: '#3E63DD',
  line: 'rgba(0,0,0,0.08)',
  // Liquid Glass qatlami (tab bar, pill, shisha tugmalar)
  glass: Platform.OS === 'android' ? '#FCFCFB' : 'rgba(255,255,255,0.86)',
  ink2: '#57534E',
  line2: 'rgba(0,0,0,0.13)',
  track: 'rgba(0,0,0,0.05)',
  soft: 'rgba(62,99,221,0.10)',
};
export const R = 12;
export const R_INPUT = 12;
export const TNUM = { fontVariant: ['tabular-nums' as const] };

/** Yumshoq soya + yorqin yuqori qirra — shisha sirtlar uchun (faqat suzuvchi elementlarda). */
export const shadow = (level: 1 | 2 = 1): ViewStyle =>
  Platform.select<ViewStyle>({
    ios: { shadowColor: '#1c1917', shadowOpacity: level === 1 ? 0.07 : 0.11, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
    android: { elevation: level === 1 ? 2 : 3 },
    default: { boxShadow: `0 6px 18px rgba(28,25,23,${level === 1 ? 0.07 : 0.1}), 0 1px 2px rgba(28,25,23,0.04), inset 0 1px 0 rgba(255,255,255,0.95)` } as ViewStyle,
  })!;

export const glassCard: ViewStyle = {
  backgroundColor: C.glass,
  borderRadius: 16,
  borderWidth: 1,
  borderColor: C.hairline,
  borderTopColor: 'rgba(255,255,255,0.95)',
  ...shadow(1),
};


/** Kuchli egri chiziqlar — standart easing'lar juda bo'sh. ease-in hech qachon ishlatilmaydi. */
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
export const EASE_SHEET = Easing.bezier(0.32, 0.72, 0, 1);

export const SUBJECTS = ['Matematika', 'Fizika', 'Ona tili va adabiyot', 'Ingliz tili', 'Metodika', 'Sinf rahbarligi'];
export const VIDEO_CATS = ["O'qitish metodlari", 'Matematika', 'Fizika', 'Ona tili', 'Ingliz tili', 'Sinfni boshqarish', 'Baholash', 'Raqamli vositalar'];
