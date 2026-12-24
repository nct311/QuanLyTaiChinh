import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SHADOWS } from '../constants/theme';
import { ALL_CATEGORIES } from '../constants/categories';
import { Category, DayGroup, Transaction } from '../types/finance';
import {
  formatDateHeaderVi,
  formatShortDateVi,
  formatVND,
} from '../utils/format';
import { triggerLightHaptic } from '../utils/haptics';

interface TransactionListProps {
  dayGroups: DayGroup[];
  customCategories: Category[];
  onPressTransaction: (tx: Transaction) => void;
  onPressEmptyAdd: () => void;
}

export const TransactionList: React.FC<TransactionListProps> = ({
  dayGroups,
  customCategories,
  onPressTransaction,
  onPressEmptyAdd,
}) => {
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
              {group.transactions.map((tx, idx) => {
                const cat = resolveCategory(tx.categoryId);
                const isLast = idx === group.transactions.length - 1;
                const amountColor =
                  tx.type === 'income'
                    ? COLORS.income
                    : tx.type === 'topup'
                    ? COLORS.topup
                    : COLORS.textPrimary;
                const sign = tx.type === 'expense' ? '-' : '+';

                return (
                  <TouchableOpacity
                    key={tx.id}
                    style={[styles.txRow, !isLast && styles.txRowDivider]}
                    activeOpacity={0.7}
                    onPress={() => {
                      triggerLightHaptic();
                      onPressTransaction(tx);
                    }}
                  >
                    <View
                      style={[
                        styles.iconCircle,
                        { backgroundColor: cat.bgColor },
                      ]}
                    >
                      <Ionicons name={cat.icon} size={20} color={cat.color} />
                    </View>

                    <View style={styles.txBody}>
                      <Text style={styles.txNote} numberOfLines={2}>
                        {tx.note}
                      </Text>
                      <View style={styles.txMetaRow}>
                        <View
                          style={[
                            styles.catBadge,
                            { backgroundColor: cat.bgColor },
                          ]}
                        >
                          <Text style={[styles.catBadgeText, { color: cat.color }]}>
                            {cat.name}
                          </Text>
                        </View>
                        <Text style={styles.txDateMeta}>
                          {formatShortDateVi(tx.date)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.txRight}>
                      <Text style={[styles.txAmount, { color: amountColor }]}>
                        {formatVND(tx.amount, sign)}
                      </Text>
                      <Text style={styles.txTypeHint}>
                        {tx.type === 'income'
                          ? 'Khoản thu'
                          : tx.type === 'topup'
                          ? 'Ví mô phỏng'
                          : 'Khoản chi'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  listWrap: {
    gap: 16,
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
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  txRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txBody: {
    flex: 1,
    gap: 5,
  },
  txNote: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  txMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  catBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  txDateMeta: {
    fontSize: 11,
    color: COLORS.textTertiary,
    fontWeight: '500',
  },
  txRight: {
    alignItems: 'flex-end',
    gap: 3,
  },
  txAmount: {
    fontSize: 15,
    fontWeight: '800',
  },
  txTypeHint: {
    fontSize: 11,
    color: COLORS.textTertiary,
    fontWeight: '500',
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
