import { Platform } from 'react-native';

export const COLORS = {
  // iOS System Grouped Backgrounds
  background: '#F2F4F7',
  surface: '#FFFFFF',
  surfaceSubtle: '#F8FAFC',
  surfacePressed: '#F1F5F9',

  // Hero Wallet Card (Deep Slate Navy - crisp, high contrast, zero cliché)
  heroBg: '#0F172A',
  heroSurface: '#1E293B',
  heroText: '#F8FAFC',
  heroMuted: '#94A3B8',

  // Text Hierarchy
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textTertiary: '#94A3B8',

  // Semantic Finance Colors
  income: '#059669',
  incomeBg: '#ECFDF5',
  incomeBorder: '#A7F3D0',

  expense: '#E11D48',
  expenseBg: '#FFF1F2',
  expenseBorder: '#FECDD3',

  topup: '#0284C7',
  topupBg: '#F0F9FF',
  topupBorder: '#BAE6FD',

  // Primary Interactive Accent (Apple System Blue-Teal)
  primary: '#0F172A',
  accent: '#0284C7',
  border: '#E2E8F0',
  divider: '#F1F5F9',
  overlay: 'rgba(15, 23, 42, 0.45)',
  danger: '#DC2626',
};

export const SHADOWS = {
  card: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
    },
    android: {
      elevation: 2,
    },
    default: {
      boxShadow: '0px 4px 14px rgba(15, 23, 42, 0.05)',
    },
  }),
  hero: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.18,
      shadowRadius: 20,
    },
    android: {
      elevation: 6,
    },
    default: {
      boxShadow: '0px 12px 28px rgba(15, 23, 42, 0.16)',
    },
  }),
  floating: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.15,
      shadowRadius: 14,
    },
    android: {
      elevation: 5,
    },
    default: {
      boxShadow: '0px 8px 20px rgba(15, 23, 42, 0.14)',
    },
  }),
};
