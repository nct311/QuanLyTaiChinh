import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SHADOWS } from '../constants/theme';
import { ALL_CATEGORIES } from '../constants/categories';
import { Category, DayGroup, Transaction, Wallet } from '../types/finance';
import { formatDateHeaderVi, formatVND } from '../utils/format';
import { triggerLightHaptic } from '../utils/haptics';
import { SwipeableTransactionRow } from './SwipeableTransactionRow';

interface TransactionListProps {
  dayGroups: DayGroup[];
  customCategories: Category[];
  wallets: Wallet[];
  selectedWalletId: string;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
  onPressEmptyAdd: () => void;
}

export const TransactionList: React.FC<TransactionListProps> = ({
  dayGroups,
  customCategories,
  wallets,
  selectedWalletId,
  onEditTransaction,
  onDeleteTransaction,
  onPressEmptyAdd,
}) => {
  const [openRowId, setOpenRowId] = useState<string | null>(null);

  const resolveCategory = (categoryId: string): Category => {
    return (
      ALL_CATEGORIES.find((c) => c.id === categoryId) ||
      customCategories.find((c) => c.id === categoryId) || {
        id: 'other',
        name: 'Khác',
        type: 'expense',
        icon: 'pricetag-outline',
        color: '#475569',
        bgColor: '#F1F5F9',
      }
    );
  };

  if (dayGroups.length === 0) {
    return (
      <View style={[styles.emptyCard, SHADOWS.card]}>
        <View style={styles.emptyIconCircle}>
          <Ionicons name="receipt-outline" size={28} color={COLORS.textTertiary} />
        </View>
        <Text style={styles.emptyTitle}>Chưa có ghi chép nào</Text>
        <Text style={styles.emptySubtitle}>
          Hãy nạp tiền mô phỏng hoặc ghi lại khoản thu, khoản chi đầu tiên của bạn.
        </Text>
        <TouchableOpacity
          style={styles.emptyActionBtn}
          onPress={() => {
            triggerLightHaptic();
            onPressEmptyAdd();
          }}
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.emptyActionText}>Ghi khoản thu / chi ngay</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.listWrap}>
      <Text style={styles.swipeHint}>
        Vuốt sang trái trên mỗi ghi chép để Sửa hoặc Xóa nhanh
      </Text>

      {dayGroups.map((group) => {
        const dayNet = group.totalIncome + group.totalTopUp - group.totalExpense;
        return (
          <View key={group.date} style={styles.daySection}>
            <View style={styles.dayHeader}>
              <View style={styles.dayTitleRow}>
                <Ionicons
                  name="calendar-clear-outline"
                  size={14}
                  color={COLORS.textSecondary}
                />
                <Text style={styles.dayTitle}>{formatDateHeaderVi(group.date)}</Text>
              </View>

              <View style={styles.dayTotalsRow}>
                {group.totalIncome > 0 && (
                  <Text style={[styles.dayMiniStat, { color: COLORS.income }]}>
                    +{formatVND(group.totalIncome).replace(' ₫', '')}
                  </Text>
                )}
                {group.totalExpense > 0 && (
                  <Text style={[styles.dayMiniStat, { color: COLORS.expense }]}>
                    −{formatVND(group.totalExpense).replace(' ₫', '')}
                  </Text>
                )}
                {group.totalIncome === 0 &&
                  group.totalExpense === 0 &&
                  group.totalTopUp > 0 && (
                    <Text style={[styles.dayMiniStat, { color: COLORS.topup }]}>
                      Nạp {formatVND(dayNet, '+')}
                    </Text>
                  )}
              </View>
            </View>

            <View style={[styles.dayCard, SHADOWS.card]}>
              {group.transactions.map((tx, idx) => (
                <SwipeableTransactionRow
                  key={tx.id}
                  transaction={tx}
                  category={resolveCategory(tx.categoryId)}
                  wallet={wallets.find((w) => w.id === tx.walletId)}
                  toWallet={
                    tx.toWalletId
                      ? wallets.find((w) => w.id === tx.toWalletId)
                      : undefined
                  }
                  selectedWalletId={selectedWalletId}
                  isLast={idx === group.transactions.length - 1}
                  isOpen={openRowId === tx.id}
                  onOpen={(id) => setOpenRowId(id)}
                  onClose={(id) =>
                    setOpenRowId((prev) => (prev === id ? null : prev))
                  }
                  onEdit={onEditTransaction}
                  onDelete={onDeleteTransaction}
                />
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  listWrap: {
    gap: 14,
  },
  swipeHint: {
    fontSize: 12,
    color: COLORS.textTertiary,
    textAlign: 'center',
    marginTop: -4,
    marginBottom: -4,
  },
  daySection: {
    gap: 8,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  dayTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dayTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  dayTotalsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dayMiniStat: {
    fontSize: 12,
    fontWeight: '700',
  },
  dayCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    overflow: 'hidden',
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 28,
    alignItems: 'center',
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 18,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 14,
  },
  emptyActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
