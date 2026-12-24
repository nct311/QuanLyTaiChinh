import AsyncStorage from '@react-native-async-storage/async-storage';
import { Category, Transaction } from '../types/finance';
import { getRelativeDateKey, getTodayKey } from '../utils/format';

const STORAGE_KEY_TX = '@quanlytaichinh_transactions_v1';
const STORAGE_KEY_CUSTOM_CATS = '@quanlytaichinh_custom_categories_v1';
const STORAGE_KEY_SEEDED = '@quanlytaichinh_seeded_v1';

function buildInitialSampleTransactions(): Transaction[] {
  const today = getTodayKey();
  const yesterday = getRelativeDateKey(-1);
  const twoDaysAgo = getRelativeDateKey(-2);
  const now = Date.now();

  return [
    {
      id: 'seed-topup-1',
      type: 'topup',
      amount: 5000000,
      categoryId: 'topup_wallet',
      note: 'Nạp số dư mô phỏng đầu tháng',
      date: twoDaysAgo,
      createdAt: now - 300000,
    },
    {
      id: 'seed-inc-1',
      type: 'income',
      amount: 12000000,
      categoryId: 'inc_salary',
      note: 'Lương chuyển khoản tháng này',
      date: twoDaysAgo,
      createdAt: now - 250000,
    },
    {
      id: 'seed-exp-1',
      type: 'expense',
      amount: 1450000,
      categoryId: 'exp_bills',
      note: 'Tiền điện, nước và Internet Wi-Fi',
      date: yesterday,
      createdAt: now - 180000,
    },
    {
      id: 'seed-exp-2',
      type: 'expense',
      amount: 320000,
      categoryId: 'exp_shopping',
      note: 'Mua đồ gia dụng siêu thị WinMart',
      date: yesterday,
      createdAt: now - 150000,
    },
    {
      id: 'seed-inc-2',
      type: 'income',
      amount: 1500000,
      categoryId: 'inc_business',
      note: 'Tiền dự án thiết kế freelance cuối tuần',
      date: today,
      createdAt: now - 90000,
    },
    {
      id: 'seed-exp-3',
      type: 'expense',
      amount: 65000,
      categoryId: 'exp_food',
      note: 'Phở bò tái lăn & trà đá bữa trưa',
      date: today,
      createdAt: now - 40000,
    },
    {
      id: 'seed-exp-4',
      type: 'expense',
      amount: 55000,
      categoryId: 'exp_coffee',
      note: 'Cà phê sữa hạt hẹn bạn',
      date: today,
      createdAt: now - 10000,
    },
  ];
}

export async function loadTransactions(): Promise<Transaction[]> {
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
    return Array.isArray(parsed) ? parsed : [];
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
