import { Category, TransactionType } from '../types/finance';

export const EXPENSE_CATEGORIES: Category[] = [
  {
    id: 'exp_food',
    name: 'Ăn uống',
    type: 'expense',
    icon: 'restaurant-outline',
    color: '#EA580C',
    bgColor: '#FFF7ED',
  },
  {
    id: 'exp_transport',
    name: 'Di chuyển',
    type: 'expense',
    icon: 'car-outline',
    color: '#0284C7',
    bgColor: '#F0F9FF',
  },
  {
    id: 'exp_shopping',
    name: 'Mua sắm',
    type: 'expense',
    icon: 'bag-handle-outline',
    color: '#E11D48',
    bgColor: '#FFF1F2',
  },
  {
    id: 'exp_bills',
    name: 'Hóa đơn & Nhà',
    type: 'expense',
    icon: 'receipt-outline',
    color: '#D97706',
    bgColor: '#FFFBEB',
  },
  {
    id: 'exp_coffee',
    name: 'Cà phê & Bạn bè',
    type: 'expense',
    icon: 'cafe-outline',
    color: '#92400E',
    bgColor: '#FEF3C7',
  },
  {
    id: 'exp_health',
    name: 'Sức khỏe',
    type: 'expense',
    icon: 'medkit-outline',
    color: '#DC2626',
    bgColor: '#FEF2F2',
  },
  {
    id: 'exp_entertainment',
    name: 'Giải trí',
    type: 'expense',
    icon: 'film-outline',
    color: '#0D9488',
    bgColor: '#F0FDFA',
  },
  {
    id: 'exp_education',
    name: 'Học tập',
    type: 'expense',
    icon: 'book-outline',
    color: '#2563EB',
    bgColor: '#EFF6FF',
  },
  {
    id: 'exp_debt',
    name: 'Thanh toán nợ',
    type: 'expense',
    icon: 'card-outline',
    color: '#4338CA',
    bgColor: '#EEF2FF',
  },
  {
    id: 'exp_other',
    name: 'Chi khác',
    type: 'expense',
    icon: 'ellipsis-horizontal-circle-outline',
    color: '#475569',
    bgColor: '#F1F5F9',
  },
];

export const INCOME_CATEGORIES: Category[] = [
  {
    id: 'inc_salary',
    name: 'Tiền lương',
    type: 'income',
    icon: 'cash-outline',
    color: '#059669',
    bgColor: '#ECFDF5',
  },
  {
    id: 'inc_bonus',
    name: 'Tiền thưởng',
    type: 'income',
    icon: 'gift-outline',
    color: '#D97706',
    bgColor: '#FFFBEB',
  },
  {
    id: 'inc_business',
    name: 'Kinh doanh / Job ngoài',
    type: 'income',
    icon: 'briefcase-outline',
    color: '#0284C7',
    bgColor: '#F0F9FF',
  },
  {
    id: 'inc_investment',
    name: 'Đầu tư & Lãi',
    type: 'income',
    icon: 'trending-up-outline',
    color: '#0D9488',
    bgColor: '#F0FDFA',
  },
  {
    id: 'inc_gift',
    name: 'Được tặng / Trợ cấp',
    type: 'income',
    icon: 'heart-outline',
    color: '#DB2777',
    bgColor: '#FDF2F8',
  },
  {
    id: 'inc_other',
    name: 'Thu khác',
    type: 'income',
    icon: 'add-circle-outline',
    color: '#475569',
    bgColor: '#F1F5F9',
  },
];

export const TOPUP_CATEGORY: Category = {
  id: 'topup_wallet',
  name: 'Nạp tiền mô phỏng',
  type: 'topup',
  icon: 'wallet-outline',
  color: '#0284C7',
  bgColor: '#F0F9FF',
};

export const TRANSFER_CATEGORY: Category = {
  id: 'transfer_wallet',
  name: 'Chuyển giữa ví',
  type: 'transfer',
  icon: 'swap-horizontal-outline',
  color: '#6366F1',
  bgColor: '#EEF2FF',
};

export const ALL_CATEGORIES: Category[] = [
  ...EXPENSE_CATEGORIES,
  ...INCOME_CATEGORIES,
  TOPUP_CATEGORY,
  TRANSFER_CATEGORY,
];

export function getCategoriesByType(type: TransactionType): Category[] {
  if (type === 'expense') return EXPENSE_CATEGORIES;
  if (type === 'income') return INCOME_CATEGORIES;
  if (type === 'transfer') return [TRANSFER_CATEGORY];
  return [TOPUP_CATEGORY];
}

export function getCategoryById(id: string): Category {
  return (
    ALL_CATEGORIES.find((cat) => cat.id === id) || {
      id: 'fallback',
      name: 'Khác',
      type: 'expense',
      icon: 'pricetag-outline',
      color: '#475569',
      bgColor: '#F1F5F9',
    }
  );
}
