import { Ionicons } from '@expo/vector-icons';

export type TransactionType = 'expense' | 'income' | 'topup' | 'transfer';

export type IoniconName = keyof typeof Ionicons.glyphMap;

export interface Wallet {
  id: string;
  name: string;
  icon: IoniconName;
  color: string;
  bgColor: string;
  createdAt: number;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: IoniconName;
  color: string;
  bgColor: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number; // positive integer in VND
  categoryId: string;
  walletId: string; // source wallet for expense/transfer, target wallet for income/topup
  toWalletId?: string; // destination wallet when type === 'transfer'
  note: string; // "về cái gì"
  date: string; // YYYY-MM-DD
  createdAt: number; // epoch ms for ordering within same date
}

export interface DayGroup {
  date: string; // YYYY-MM-DD
  transactions: Transaction[];
  totalIncome: number;
  totalExpense: number;
  totalTopUp: number;
}

export interface LedgerSummary {
  balance: number;
  totalIncome: number;
  totalExpense: number;
  totalTopUp: number;
}
