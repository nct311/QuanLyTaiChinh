import { IoniconName, Wallet } from '../types/finance';

export const DEFAULT_WALLET_ID = 'wallet_cash';
export const ALL_WALLETS_ID = 'all';

export const DEFAULT_WALLETS: Wallet[] = [
  {
    id: 'wallet_cash',
    name: 'Tiền mặt',
    icon: 'cash-outline',
    color: '#059669',
    bgColor: '#ECFDF5',
    createdAt: 1,
  },
  {
    id: 'wallet_bank',
    name: 'Ngân hàng',
    icon: 'card-outline',
    color: '#0284C7',
    bgColor: '#F0F9FF',
    createdAt: 2,
  },
  {
    id: 'wallet_ewallet',
    name: 'Ví điện tử',
    icon: 'phone-portrait-outline',
    color: '#7C3AED',
    bgColor: '#F5F3FF',
    createdAt: 3,
  },
];

export const WALLET_ICON_CHOICES: IoniconName[] = [
  'cash-outline',
  'card-outline',
  'wallet-outline',
  'phone-portrait-outline',
  'business-outline',
  'trending-up-outline',
  'briefcase-outline',
  'home-outline',
  'diamond-outline',
  'airplane-outline',
];

export const WALLET_COLOR_CHOICES: Array<{ color: string; bgColor: string }> = [
  { color: '#059669', bgColor: '#ECFDF5' }, // Emerald
  { color: '#0284C7', bgColor: '#F0F9FF' }, // Sky
  { color: '#7C3AED', bgColor: '#F5F3FF' }, // Violet
  { color: '#EA580C', bgColor: '#FFF7ED' }, // Orange
  { color: '#E11D48', bgColor: '#FFF1F2' }, // Rose
  { color: '#D97706', bgColor: '#FFFBEB' }, // Amber
  { color: '#0D9488', bgColor: '#F0FDFA' }, // Teal
  { color: '#334155', bgColor: '#F1F5F9' }, // Slate
];
