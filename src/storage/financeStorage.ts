import AsyncStorage from '@react-native-async-storage/async-storage';
import { Category, Transaction, Wallet } from '../types/finance';
import {
  ALL_WALLETS_ID,
  DEFAULT_WALLET_ID,
  DEFAULT_WALLETS,
} from '../constants/wallets';
import { getRelativeDateKey, getTodayKey } from '../utils/format';

const STORAGE_KEY_TX = '@quanlytaichinh_transactions_v1';
const STORAGE_KEY_CUSTOM_CATS = '@quanlytaichinh_custom_categories_v1';
const STORAGE_KEY_SEEDED = '@quanlytaichinh_seeded_v1';
const STORAGE_KEY_WALLETS = '@quanlytaichinh_wallets_v1';
const STORAGE_KEY_SELECTED_WALLET = '@quanlytaichinh_selected_wallet_v1';

function buildInitialSampleTransactions(): Transaction[] {
  const today = getTodayKey();
  const yesterday = getRelativeDateKey(-1);
  const twoDaysAgo = getRelativeDateKey(-2);
  const now = Date.now();

  return [
    {
      id: 'seed-topup-1',
      type: 'topup',
      amount: 3000000,
      categoryId: 'topup_wallet',
      walletId: 'wallet_bank',
      note: 'Nạp số dư mô phỏng đầu tháng',
      date: twoDaysAgo,
      createdAt: now - 300000,
    },
    {
      id: 'seed-topup-2',
      type: 'topup',
      amount: 2000000,
      categoryId: 'topup_wallet',
      walletId: 'wallet_cash',
      note: 'Tiền mặt mang theo đầu tháng',
      date: twoDaysAgo,
      createdAt: now - 280000,
    },
    {
      id: 'seed-inc-1',
      type: 'income',
      amount: 12000000,
      categoryId: 'inc_salary',
      walletId: 'wallet_bank',
      note: 'Lương chuyển khoản tháng này',
      date: twoDaysAgo,
      createdAt: now - 250000,
    },
    {
      id: 'seed-exp-1',
      type: 'expense',
      amount: 1450000,
      categoryId: 'exp_bills',
      walletId: 'wallet_bank',
      note: 'Tiền điện, nước và Internet Wi-Fi',
      date: yesterday,
      createdAt: now - 180000,
    },
    {
      id: 'seed-exp-2',
      type: 'expense',
      amount: 320000,
      categoryId: 'exp_shopping',
      walletId: 'wallet_ewallet',
      note: 'Mua đồ gia dụng siêu thị WinMart',
      date: yesterday,
      createdAt: now - 150000,
    },
    {
      id: 'seed-transfer-1',
      type: 'transfer',
      amount: 1000000,
      categoryId: 'transfer_wallet',
      walletId: 'wallet_bank',
      toWalletId: 'wallet_ewallet',
      note: 'Nạp tiền từ Ngân hàng sang Ví điện tử',
      date: yesterday,
      createdAt: now - 160000,
    },
    {
      id: 'seed-inc-2',
      type: 'income',
      amount: 1500000,
      categoryId: 'inc_business',
      walletId: 'wallet_bank',
      note: 'Tiền dự án thiết kế freelance cuối tuần',
      date: today,
      createdAt: now - 90000,
    },
    {
      id: 'seed-exp-3',
      type: 'expense',
      amount: 65000,
      categoryId: 'exp_food',
      walletId: 'wallet_cash',
      note: 'Phở bò tái lăn & trà đá bữa trưa',
      date: today,
      createdAt: now - 40000,
    },
    {
      id: 'seed-exp-4',
      type: 'expense',
      amount: 55000,
      categoryId: 'exp_coffee',
      walletId: 'wallet_cash',
      note: 'Cà phê sữa hạt hẹn bạn',
      date: today,
      createdAt: now - 10000,
    },
  ];
}

export async function loadWallets(): Promise<Wallet[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_WALLETS);
    if (!raw) {
      await AsyncStorage.setItem(
        STORAGE_KEY_WALLETS,
        JSON.stringify(DEFAULT_WALLETS)
      );
      return DEFAULT_WALLETS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    await AsyncStorage.setItem(
      STORAGE_KEY_WALLETS,
      JSON.stringify(DEFAULT_WALLETS)
    );
    return DEFAULT_WALLETS;
  } catch {
    return DEFAULT_WALLETS;
  }
}

export async function saveWallets(wallets: Wallet[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY_WALLETS, JSON.stringify(wallets));
}

export async function loadSelectedWalletId(): Promise<string> {
  try {
    const val = await AsyncStorage.getItem(STORAGE_KEY_SELECTED_WALLET);
    return val || ALL_WALLETS_ID;
  } catch {
    return ALL_WALLETS_ID;
  }
}

export async function saveSelectedWalletId(walletId: string): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY_SELECTED_WALLET, walletId);
}

export async function loadTransactions(
  fallbackWalletId: string = DEFAULT_WALLET_ID
): Promise<Transaction[]> {
  try {
    const seeded = await AsyncStorage.getItem(STORAGE_KEY_SEEDED);
    const raw = await AsyncStorage.getItem(STORAGE_KEY_TX);

    if (!seeded && !raw) {
      const initial = buildInitialSampleTransactions();
      await AsyncStorage.setItem(STORAGE_KEY_TX, JSON.stringify(initial));
      await AsyncStorage.setItem(STORAGE_KEY_SEEDED, 'true');
      return initial;
    }

    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    // Migrate legacy transactions that don't have walletId yet
    let needsSave = false;
    const migrated: Transaction[] = parsed.map((tx: Partial<Transaction>) => {
      if (!tx.walletId) {
        needsSave = true;
        return {
          ...(tx as Transaction),
          walletId: fallbackWalletId,
        };
      }
      return tx as Transaction;
    });

    if (needsSave) {
      await AsyncStorage.setItem(STORAGE_KEY_TX, JSON.stringify(migrated));
    }

    return migrated;
  } catch {
    return [];
  }
}

export async function saveTransactions(transactions: Transaction[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY_TX, JSON.stringify(transactions));
  await AsyncStorage.setItem(STORAGE_KEY_SEEDED, 'true');
}

export async function loadCustomCategories(): Promise<Category[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_CUSTOM_CATS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveCustomCategories(categories: Category[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY_CUSTOM_CATS, JSON.stringify(categories));
}
