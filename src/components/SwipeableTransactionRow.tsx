import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { Category, Transaction, Wallet } from '../types/finance';
import { formatShortDateVi, formatVND } from '../utils/format';
import { triggerLightHaptic, triggerSuccessHaptic } from '../utils/haptics';

const ACTION_BUTTON_WIDTH = 74;
const TOTAL_ACTIONS_WIDTH = ACTION_BUTTON_WIDTH * 2; // 148px

interface SwipeableTransactionRowProps {
  transaction: Transaction;
  category: Category;
  wallet?: Wallet;
  toWallet?: Wallet;
  selectedWalletId: string;
  isLast: boolean;
  isOpen: boolean;
  onOpen: (id: string) => void;
  onClose: (id: string) => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}

export const SwipeableTransactionRow: React.FC<SwipeableTransactionRowProps> = ({
  transaction,
  category,
  wallet,
  toWallet,
  selectedWalletId,
  isLast,
  isOpen,
  onOpen,
  onClose,
  onEdit,
  onDelete,
}) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const currentOffset = useRef(0);

  const animateTo = (toValue: number) => {
    currentOffset.current = toValue;
    Animated.spring(translateX, {
      toValue,
      useNativeDriver: true,
      tension: 80,
      friction: 12,
    }).start();
  };

  useEffect(() => {
    if (!isOpen && currentOffset.current !== 0) {
      animateTo(0);
    }
  }, [isOpen]);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .activeOffsetX([-12, 12])
        .failOffsetY([-10, 10])
        .onUpdate((event) => {
          const base = isOpen ? -TOTAL_ACTIONS_WIDTH : 0;
          let nextX = base + event.translationX;
          if (nextX > 0) {
            nextX = 0;
          } else if (nextX < -TOTAL_ACTIONS_WIDTH) {
            // Subtle rubber-band resistance
            const overflow = nextX + TOTAL_ACTIONS_WIDTH;
            nextX = -TOTAL_ACTIONS_WIDTH + overflow * 0.25;
          }
          currentOffset.current = nextX;
          translateX.setValue(nextX);
        })
        .onEnd((event) => {
          const shouldOpen =
            currentOffset.current < -TOTAL_ACTIONS_WIDTH * 0.42 ||
            event.velocityX < -450;

          if (shouldOpen) {
            if (!isOpen) triggerLightHaptic();
            animateTo(-TOTAL_ACTIONS_WIDTH);
            onOpen(transaction.id);
          } else {
            animateTo(0);
            if (isOpen) onClose(transaction.id);
          }
        }),
    [isOpen, transaction.id, onOpen, onClose, translateX]
  );

  const isTransfer = transaction.type === 'transfer';
  const isIncomingTransfer =
    isTransfer &&
    selectedWalletId !== 'all' &&
    transaction.toWalletId === selectedWalletId;
  const isOutgoingTransfer =
    isTransfer &&
    selectedWalletId !== 'all' &&
    transaction.walletId === selectedWalletId;

  const amountColor = isTransfer
    ? isIncomingTransfer
      ? COLORS.income
      : isOutgoingTransfer
      ? COLORS.textPrimary
      : '#4F46E5'
    : transaction.type === 'income'
    ? COLORS.income
    : transaction.type === 'topup'
    ? COLORS.topup
    : COLORS.textPrimary;

  const sign: '+' | '-' | undefined = isTransfer
    ? isIncomingTransfer
      ? '+'
      : isOutgoingTransfer
      ? '-'
      : undefined
    : transaction.type === 'expense'
    ? '-'
    : '+';

  const typeHint = isTransfer
    ? isIncomingTransfer
      ? `Từ ${wallet?.name || 'ví khác'}`
      : isOutgoingTransfer
      ? `Sang ${toWallet?.name || 'ví khác'}`
      : 'Chuyển ví'
    : transaction.type === 'income'
    ? 'Khoản thu'
    : transaction.type === 'topup'
    ? 'Nạp ví'
    : 'Khoản chi';

  const walletTagText = isTransfer
    ? `${wallet?.name || 'Ví'} → ${toWallet?.name || 'Ví'}`
    : wallet?.name;

  const handleRowPress = () => {
    if (isOpen) {
      animateTo(0);
      onClose(transaction.id);
      return;
    }
    triggerLightHaptic();
    onEdit(transaction);
  };

  const handleEditPress = () => {
    triggerLightHaptic();
    animateTo(0);
    onClose(transaction.id);
    onEdit(transaction);
  };

  const handleDeletePress = () => {
    triggerSuccessHaptic();
    animateTo(0);
    onClose(transaction.id);
    onDelete(transaction);
  };

  return (
    <View style={[styles.wrapper, !isLast && styles.rowDivider]}>
      {/* Right-side Swipe Actions (Edit + Delete) */}
      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          activeOpacity={0.85}
          onPress={handleEditPress}
          accessibilityLabel="Chỉnh sửa ghi chép"
        >
          <Ionicons name="create-outline" size={20} color="#FFFFFF" />
          <Text style={styles.actionText}>Sửa</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          activeOpacity={0.85}
          onPress={handleDeletePress}
          accessibilityLabel="Xóa ghi chép"
        >
          <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
          <Text style={styles.actionText}>Xóa</Text>
        </TouchableOpacity>
      </View>

      {/* Foreground Swipeable Row */}
      <GestureDetector gesture={panGesture}>
        <Animated.View
          style={[
            styles.foreground,
            { transform: [{ translateX }] },
          ]}
        >
          <TouchableOpacity
            style={styles.txRow}
            activeOpacity={0.75}
            onPress={handleRowPress}
          >
            <View
              style={[
                styles.iconCircle,
                { backgroundColor: category.bgColor },
              ]}
            >
              <Ionicons name={category.icon} size={20} color={category.color} />
            </View>

            <View style={styles.txBody}>
              <Text style={styles.txNote} numberOfLines={2}>
                {transaction.note}
              </Text>
              <View style={styles.txMetaRow}>
                <View
                  style={[
                    styles.catBadge,
                    { backgroundColor: category.bgColor },
                  ]}
                >
                  <Text style={[styles.catBadgeText, { color: category.color }]}>
                    {category.name}
                  </Text>
                </View>
                {walletTagText && (selectedWalletId === 'all' || isTransfer) && (
                  <View style={styles.walletBadge}>
                    <Ionicons
                      name={wallet?.icon || 'wallet-outline'}
                      size={10}
                      color={COLORS.textSecondary}
                    />
                    <Text style={styles.walletBadgeText} numberOfLines={1}>
                      {walletTagText}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.txRight}>
              <Text style={[styles.txAmount, { color: amountColor }]}>
                {formatVND(transaction.amount, sign)}
              </Text>
              <Text style={styles.txTypeHint}>{typeHint}</Text>
            </View>
          </TouchableOpacity>
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  actionsContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: TOTAL_ACTIONS_WIDTH,
    flexDirection: 'row',
  },
  actionButton: {
    width: ACTION_BUTTON_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  editButton: {
    backgroundColor: COLORS.accent,
  },
  deleteButton: {
    backgroundColor: COLORS.expense,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  foreground: {
    backgroundColor: COLORS.surface,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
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
    flexWrap: 'wrap',
    gap: 6,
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
  walletBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    maxWidth: 140,
  },
  walletBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSecondary,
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
});
