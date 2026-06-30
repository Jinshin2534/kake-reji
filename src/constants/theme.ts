import '@/global.css';

import { Platform } from 'react-native';

/** アプリ全体のカラーパレット（ライト / ダーク）。 */
export const Colors = {
  light: {
    text: '#11181C',
    textSecondary: '#5B6770',
    textMuted: '#909AA2',
    background: '#F3F4F6',
    card: '#FFFFFF',
    cardAlt: '#F6F8FA',
    border: '#E4E7EB',
    primary: '#2F6BFF',
    onPrimary: '#FFFFFF',
    positive: '#1E9E57',
    positiveBg: '#E7F6ED',
    negative: '#DE474C',
    negativeBg: '#FBEAEA',
    chipBg: '#EDF0F4',
    // 各モードのアクセント色
    parimutuel: '#7C4DFF',
    fixed: '#0E9F8E',
    score: '#EF8A12',
  },
  dark: {
    text: '#ECEDEE',
    textSecondary: '#9BA1A6',
    textMuted: '#6C7278',
    background: '#0D1013',
    card: '#171A1E',
    cardAlt: '#1F2429',
    border: '#2A2F35',
    primary: '#5689FF',
    onPrimary: '#08101F',
    positive: '#41C079',
    positiveBg: '#11301E',
    negative: '#F0686C',
    negativeBg: '#33191A',
    chipBg: '#23292F',
    parimutuel: '#A088FF',
    fixed: '#33B9A8',
    score: '#F6A53D',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
/** ライト/ダークどちらの色セットも代入できるよう、値は string に緩める。 */
export type Theme = { [K in ThemeColor]: string };

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const MaxContentWidth = 720;

export const Fonts = Platform.select({
  ios: { sans: 'system-ui', rounded: 'ui-rounded', mono: 'ui-monospace' },
  default: { sans: 'normal', rounded: 'normal', mono: 'monospace' },
  web: { sans: 'system-ui, sans-serif', rounded: 'system-ui, sans-serif', mono: 'monospace' },
})!;
