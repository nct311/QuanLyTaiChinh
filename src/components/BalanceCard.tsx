import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SHADOWS } from '../constants/theme';
import { LedgerSummary, Wallet } from '../types/finance';
import { formatVND } from '../utils/format';
import { triggerLightHaptic } from '../utils/haptics';

interface BalanceCardProps {
  summary: LedgerSummary;
  activeWallet: Wallet | null; // null = Tất cả ví
  walletCount: number;
  canTransfer: boolean;
  onPressTopUp: () => void;
  onPressTransfer: () => void;
  onPressAddIncome: () => void;
  onPressAddExpense: () => void;
}

export const BalanceCard: React.FC<BalanceCardProps> = ({
  summary,
  activeWallet,
  walletCount,
  canTransfer,
  onPressTopUp,
  onPressTransfer,
  onPressAddIncome,
  onPressAddExpense,
}) => {
  const [hidden, setHidden] = useState(false);
  const isNegative = summary.balance < 0;

  return (
    <View style={[styles.container, SHADOWS.hero]}>
      <View style={styles.topRow}>
        <View style={styles.badge}>
          <Ionicons
            name={activeWallet ? activeWallet.icon : 'layers-outline'}
            size={14}
            color={activeWallet ? '#38BDF8' : '#A5B4FC'}
          />
          <Text style={styles.badgeText}>
            {activeWallet
              ? `Ví: ${activeWallet.name}`
              : `Tổng tài sản • ${walletCount} ví`}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => {
            triggerLightHaptic();
            setHidden((h) => !h);
          }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel="Ẩn hoặc hiện số dư"
        >
          <Ionicons
            name={hidden ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color={COLORS.heroMuted}
          />
        </TouchableOpacity>
      </View>

      <Text style={styles.balanceLabel}>
        {activeWallet ? `Số dư ví ${activeWallet.name}` : 'Tổng số dư tất cả ví'}
      </Text>
      <Text
        style={[styles.balanceValue, isNegative && styles.negativeBalance]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {hidden ? '•••••••• ₫' : formatVND(summary.balance)}
      </Text>

      {isNegative && !hidden && (
        <View style={styles.warningBanner}>
          <Ionicons name="information-circle-outline" size={15} color="#FDA4AF" />
          <Text style={styles.warningText}>
            Chi tiêu đang vượt số dư. Bạn có thể nạp thêm tiền mô phỏng hoặc chuyển từ ví khác.
          </Text>
        </View>
      )}

      <View style={styles.metricsRow}>
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Đã nạp ví</Text>
          <Text style={[styles.metricValue, { color: '#38BDF8' }]} numberOfLines={1}>
            {hidden ? '••••' : formatVND(summary.totalTopUp)}
          </Text>
        </View>

        <View style={styles.metricDivider} />

        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Tổng thu</Text>
          <Text style={[styles.metricValue, { color: '#34D399' }]} numberOfLines={1}>
            {hidden ? '••••' : formatVND(summary.totalIncome, '+')}
          </Text>
        </View>

        <View style={styles.metricDivider} />

        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Tổng chi</Text>
          <Text style={[styles.metricValue, { color: '#FB7185' }]} numberOfLines={1}>
            {hidden ? '••••' : formatVND(summary.totalExpense, '-')}
          </Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          id="btn-open-topup"
          style={[styles.actionBtn, styles.actionTopUp]}
          activeOpacity={0.85}
          onPress={() => {
            triggerLightHaptic();
            onPressTopUp();
          }}
        >
          <Ionicons name="add-circle-outline" size={18} color="#0284C7" />
          <Text style={[styles.actionText, { color: '#0369A1' }]} numberOfLines={1}>
            Nạp tiền
          </Text>
        </TouchableOpacity>

        {canTransfer && (
          <TouchableOpacity
            id="btn-open-transfer"
            style={[styles.actionBtn, styles.actionTransfer]}
            activeOpacity={0.85}
            onPress={() => {
              triggerLightHaptic();
              onPressTransfer();
            }}
          >
            <Ionicons name="swap-horizontal" size={18} color="#4F46E5" />
            <Text style={[styles.actionText, { color: '#4338CA' }]} numberOfLines={1}>
              Chuyển ví
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          id="btn-open-income"
          style={[styles.actionBtn, styles.actionIncome]}
          activeOpacity={0.85}
          onPress={() => {
            triggerLightHaptic();
            onPressAddIncome();
          }}
        >
          <Ionicons name="arrow-down-outline" size={18} color="#059669" />
          <Text style={[styles.actionText, { color: '#047857' }]} numberOfLines={1}>
            Ghi Thu
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          id="btn-open-expense"
          style={[styles.actionBtn, styles.actionExpense]}
          activeOpacity={0.85}
          onPress={() => {
            triggerLightHaptic();
            onPressAddExpense();
          }}
        >
          <Ionicons name="arrow-up-outline" size={18} color="#FFFFFF" />
          <Text style={[styles.actionText, { color: '#FFFFFF' }]} numberOfLines={1}>
            Ghi Chi
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.heroBg,
    borderRadius: 24,
    padding: 20,
    marginBottom: 18,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.heroSurface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#CBD5E1',
  },
  balanceLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.heroMuted,
    marginBottom: 4,
  },
  balanceValue: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.heroText,
    letterSpacing: -0.6,
    marginBottom: 14,
  },
  negativeBalance: {
    color: '#FDA4AF',
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(225, 29, 72, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    marginBottom: 14,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: '#FECDD3',
    lineHeight: 16,
  },
  metricsRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.heroSurface,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 10,
    marginBottom: 16,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  metricDivider: {
    width: 1,
    backgroundColor: 'rgba(148, 163, 184, 0.18)',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.heroMuted,
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 14,
  },
  actionTopUp: {
    backgroundColor: '#E0F2FE',
  },
  actionTransfer: {
    backgroundColor: '#EEF2FF',
  },
  actionIncome: {
    backgroundColor: '#D1FAE5',
  },
  actionExpense: {
    backgroundColor: '#E11D48',
  },
  actionText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
