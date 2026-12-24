import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SHADOWS } from '../constants/theme';
import { ALL_CATEGORIES } from '../constants/categories';
import { Category, Transaction } from '../types/finance';
import { formatVND } from '../utils/format';
import { triggerLightHaptic } from '../utils/haptics';

interface CategorySummaryViewProps {
  transactions: Transaction[];
  customCategories: Category[];
}

export const CategorySummaryView: React.FC<CategorySummaryViewProps> = ({
  transactions,
  customCategories,
}) => {
  const [viewType, setViewType] = useState<'expense' | 'income'>('expense');

  const breakdown = useMemo(() => {
    const filtered = transactions.filter((t) => t.type === viewType);
    const total = filtered.reduce((acc, t) => acc + t.amount, 0);
    const map = new Map<
      string,
      { category: Category; amount: number; count: number }
    >();

    for (const tx of filtered) {
      const cat =
        ALL_CATEGORIES.find((c) => c.id === tx.categoryId) ||
        customCategories.find((c) => c.id === tx.categoryId) || {
          id: 'other',
          name: 'Khác',
          type: viewType,
          icon: 'pricetag-outline' as const,
          color: '#475569',
          bgColor: '#F1F5F9',
        };
      const existing = map.get(cat.id);
      if (existing) {
        existing.amount += tx.amount;
        existing.count += 1;
      } else {
        map.set(cat.id, { category: cat, amount: tx.amount, count: 1 });
      }
    }

    const items = Array.from(map.values()).sort((a, b) => b.amount - a.amount);
    return { total, items };
  }, [transactions, customCategories, viewType]);

  return (
    <View style={[styles.card, SHADOWS.card]}>
      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            viewType === 'expense' && styles.toggleBtnActive,
          ]}
          onPress={() => {
            triggerLightHaptic();
            setViewType('expense');
          }}
        >
          <Text
            style={[
              styles.toggleText,
              viewType === 'expense' && { color: COLORS.expense, fontWeight: '700' },
            ]}
          >
            Phân tích Chi tiêu
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.toggleBtn,
            viewType === 'income' && styles.toggleBtnActive,
          ]}
          onPress={() => {
            triggerLightHaptic();
            setViewType('income');
          }}
        >
          <Text
            style={[
              styles.toggleText,
              viewType === 'income' && { color: COLORS.income, fontWeight: '700' },
            ]}
          >
            Phân tích Khoản thu
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.totalBanner}>
        <Text style={styles.totalLabel}>
          {viewType === 'expense' ? 'Tổng chi trong kỳ' : 'Tổng thu trong kỳ'}
        </Text>
        <Text
          style={[
            styles.totalAmount,
            { color: viewType === 'expense' ? COLORS.expense : COLORS.income },
          ]}
        >
          {formatVND(breakdown.total)}
        </Text>
      </View>

      {breakdown.items.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>
            Chưa có dữ liệu {viewType === 'expense' ? 'chi tiêu' : 'khoản thu'} trong kỳ này.
          </Text>
        </View>
      ) : (
        <View style={styles.rows}>
          {breakdown.items.map((item) => {
            const pct =
              breakdown.total > 0
                ? Math.round((item.amount / breakdown.total) * 100)
                : 0;
            return (
              <View key={item.category.id} style={styles.catRow}>
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: item.category.bgColor },
                  ]}
                >
                  <Ionicons
                    name={item.category.icon}
                    size={19}
                    color={item.category.color}
                  />
                </View>

                <View style={styles.catInfo}>
                  <View style={styles.catTopLine}>
                    <Text style={styles.catTitle}>
                      {item.category.name}{' '}
                      <Text style={styles.catCount}>({item.count})</Text>
                    </Text>
                    <Text style={styles.catAmount}>
                      {formatVND(item.amount)} • {pct}%
                    </Text>
                  </View>

                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          width: `${Math.max(pct, 4)}%`,
                          backgroundColor: item.category.color,
                        },
                      ]}
                    />
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 16,
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 9,
  },
  toggleBtnActive: {
    backgroundColor: COLORS.surface,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  totalBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 14,
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: '800',
  },
  emptyWrap: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textTertiary,
  },
  rows: {
    gap: 14,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catInfo: {
    flex: 1,
    gap: 6,
  },
  catTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  catCount: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textTertiary,
  },
  catAmount: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  barTrack: {
    height: 7,
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
});
