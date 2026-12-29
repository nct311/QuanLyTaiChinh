import { DayGroup, LedgerSummary, Transaction } from '../types/finance';

export function formatVND(amount: number, showSign?: '+' | '-' | 'auto'): string {
  const absVal = Math.abs(Math.round(amount));
  const formatted = absVal.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  if (showSign === '+') return `+${formatted} ₫`;
  if (showSign === '-') return `-${formatted} ₫`;
  if (showSign === 'auto') {
    if (amount > 0) return `+${formatted} ₫`;
    if (amount < 0) return `-${formatted} ₫`;
  }
  return `${amount < 0 ? '-' : ''}${formatted} ₫`;
}

export function formatNumberInput(rawText: string): string {
  const digits = rawText.replace(/\D/g, '');
  if (!digits) return '';
  const cleaned = digits.replace(/^0+(?=\d)/, '');
  return cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function parseNumberInput(formatted: string): number {
  const digits = formatted.replace(/\D/g, '');
  if (!digits) return 0;
  return parseInt(digits, 10);
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function getRelativeDateKey(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return toDateKey(d);
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

const WEEKDAYS_VI = [
  'Chủ Nhật',
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
];

export function formatDateHeaderVi(dateKey: string): string {
  const today = getTodayKey();
  const yesterday = getRelativeDateKey(-1);
  const dateObj = parseDateKey(dateKey);
  const weekday = WEEKDAYS_VI[dateObj.getDay()];
  const [y, m, d] = dateKey.split('-');
  const ddmmyyyy = `${d}/${m}/${y}`;

  if (dateKey === today) {
    return `Hôm nay • ${ddmmyyyy}`;
  }
  if (dateKey === yesterday) {
    return `Hôm qua • ${ddmmyyyy}`;
  }
  return `${weekday}, ${ddmmyyyy}`;
}

export function formatShortDateVi(dateKey: string): string {
  const [y, m, d] = dateKey.split('-');
  return `${d}/${m}/${y}`;
}

export function getMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7); // YYYY-MM
}

export function formatMonthLabelVi(monthKey: string): string {
  if (monthKey === 'ALL') return 'Tất cả thời gian';
  const [y, m] = monthKey.split('-');
  return `Tháng ${parseInt(m, 10)}/${y}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  const ny = d.getFullYear();
  const nm = String(d.getMonth() + 1).padStart(2, '0');
  return `${ny}-${nm}`;
}

export function computeSummary(
  transactions: Transaction[],
  walletId?: string
): LedgerSummary {
  let totalIncome = 0;
  let totalExpense = 0;
  let totalTopUp = 0;
  let transferNet = 0;

  const filterByWallet = Boolean(walletId && walletId !== 'all');

  for (const tx of transactions) {
    if (filterByWallet) {
      if (tx.type === 'transfer') {
        if (tx.walletId === walletId && tx.toWalletId !== walletId) {
          transferNet -= tx.amount;
        } else if (tx.toWalletId === walletId && tx.walletId !== walletId) {
          transferNet += tx.amount;
        }
        continue;
      }

      if (tx.walletId !== walletId) continue;

      if (tx.type === 'income') totalIncome += tx.amount;
      else if (tx.type === 'expense') totalExpense += tx.amount;
      else if (tx.type === 'topup') totalTopUp += tx.amount;
    } else {
      if (tx.type === 'income') totalIncome += tx.amount;
      else if (tx.type === 'expense') totalExpense += tx.amount;
      else if (tx.type === 'topup') totalTopUp += tx.amount;
      // transfers across wallets are net-zero in total net worth
    }
  }

  return {
    balance: totalTopUp + totalIncome - totalExpense + transferNet,
    totalIncome,
    totalExpense,
    totalTopUp,
  };
}

export function computeWalletBalances(
  transactions: Transaction[],
  walletIds: string[]
): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const id of walletIds) {
    balances[id] = 0;
  }

  for (const tx of transactions) {
    if (tx.type === 'income' || tx.type === 'topup') {
      balances[tx.walletId] = (balances[tx.walletId] || 0) + tx.amount;
    } else if (tx.type === 'expense') {
      balances[tx.walletId] = (balances[tx.walletId] || 0) - tx.amount;
    } else if (tx.type === 'transfer') {
      balances[tx.walletId] = (balances[tx.walletId] || 0) - tx.amount;
      if (tx.toWalletId) {
        balances[tx.toWalletId] = (balances[tx.toWalletId] || 0) + tx.amount;
      }
    }
  }

  return balances;
}

export function transactionBelongsToWallet(
  tx: Transaction,
  walletId: string
): boolean {
  if (!walletId || walletId === 'all') return true;
  if (tx.type === 'transfer') {
    return tx.walletId === walletId || tx.toWalletId === walletId;
  }
  return tx.walletId === walletId;
}

export function groupTransactionsByDay(
  transactions: Transaction[],
  selectedWalletId?: string
): DayGroup[] {
  const sorted = [...transactions].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt - a.createdAt;
  });

  const map = new Map<string, DayGroup>();

  for (const tx of sorted) {
    let group = map.get(tx.date);
    if (!group) {
      group = {
        date: tx.date,
        transactions: [],
        totalIncome: 0,
        totalExpense: 0,
        totalTopUp: 0,
      };
      map.set(tx.date, group);
    }
    group.transactions.push(tx);
    if (tx.type === 'income') group.totalIncome += tx.amount;
    else if (tx.type === 'expense') group.totalExpense += tx.amount;
    else if (tx.type === 'topup') group.totalTopUp += tx.amount;
    else if (tx.type === 'transfer' && selectedWalletId && selectedWalletId !== 'all') {
      if (tx.toWalletId === selectedWalletId && tx.walletId !== selectedWalletId) {
        group.totalIncome += tx.amount;
      } else if (tx.walletId === selectedWalletId && tx.toWalletId !== selectedWalletId) {
        group.totalExpense += tx.amount;
      }
    }
  }

  return Array.from(map.values());
}
