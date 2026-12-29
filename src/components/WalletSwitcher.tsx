import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SHADOWS } from '../constants/theme';
import { ALL_WALLETS_ID } from '../constants/wallets';
import { Wallet } from '../types/finance';
import { formatVND } from '../utils/format';
import { triggerLightHaptic } from '../utils/haptics';

interface WalletSwitcherProps {
  wallets: Wallet[];
  selectedWalletId: string;
  walletBalances: Record<string, number>;
  totalBalance: number;
  onSelectWallet: (walletId: string) => void;
  onPressAddWallet: () => void;
  onPressManageWallets: () => void;
}

export const WalletSwitcher: React.FC<WalletSwitcherProps> = ({
  wallets,
  selectedWalletId,
  walletBalances,
  totalBalance,
  onSelectWallet,
  onPressAddWallet,
  onPressManageWallets,
}) => {
  const isAllSelected = selectedWalletId === ALL_WALLETS_ID;

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* All Wallets chip */}
        <TouchableOpacity
          id="wallet-chip-all"
          style={[
            styles.chip,
            SHADOWS.card,
            isAllSelected && styles.chipActive,
          ]}
          activeOpacity={0.82}
          onPress={() => {
            triggerLightHaptic();
            onSelectWallet(ALL_WALLETS_ID);
          }}
          onLongPress={() => {
            triggerLightHaptic();
            onPressManageWallets();
          }}
        >
          <View
            style={[
              styles.iconWrap,
              {
                backgroundColor: isAllSelected
                  ? 'rgba(255, 255, 255, 0.16)'
                  : '#EEF2FF',
              },
            ]}
          >
            <Ionicons
              name="layers-outline"
              size={15}
              color={isAllSelected ? '#FFFFFF' : '#4338CA'}
            />
          </View>
          <View style={styles.chipTextCol}>
            <Text
              style={[
                styles.chipName,
                isAllSelected && styles.chipNameActive,
              ]}
              numberOfLines={1}
            >
              Tất cả ví ({wallets.length})
            </Text>
            <Text
              style={[
                styles.chipBalance,
                isAllSelected && styles.chipBalanceActive,
              ]}
              numberOfLines={1}
            >
              {formatVND(totalBalance)}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Individual wallet chips */}
        {wallets.map((wallet) => {
          const active = selectedWalletId === wallet.id;
          const balance = walletBalances[wallet.id] || 0;

          return (
            <TouchableOpacity
              key={wallet.id}
              id={`wallet-chip-${wallet.id}`}
              style={[
                styles.chip,
                SHADOWS.card,
                active && styles.chipActive,
              ]}
              activeOpacity={0.82}
              onPress={() => {
                triggerLightHaptic();
                onSelectWallet(wallet.id);
              }}
              onLongPress={() => {
                triggerLightHaptic();
                onPressManageWallets();
              }}
            >
              <View
                style={[
                  styles.iconWrap,
                  {
                    backgroundColor: active
                      ? 'rgba(255, 255, 255, 0.16)'
                      : wallet.bgColor,
                  },
                ]}
              >
                <Ionicons
                  name={wallet.icon}
                  size={15}
                  color={active ? '#FFFFFF' : wallet.color}
                />
              </View>
              <View style={styles.chipTextCol}>
                <Text
                  style={[styles.chipName, active && styles.chipNameActive]}
                  numberOfLines={1}
                >
                  {wallet.name}
                </Text>
                <Text
                  style={[
                    styles.chipBalance,
                    balance < 0 && !active && styles.chipBalanceNegative,
                    active && styles.chipBalanceActive,
                  ]}
                  numberOfLines={1}
                >
                  {formatVND(balance)}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}

        {/* Add wallet quick button */}
        <TouchableOpacity
          id="btn-add-wallet-inline"
          style={styles.addChip}
          activeOpacity={0.78}
          onPress={() => {
            triggerLightHaptic();
            onPressAddWallet();
          }}
        >
          <Ionicons name="add-circle-outline" size={18} color={COLORS.accent} />
          <Text style={styles.addChipText}>Thêm ví</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
    marginHorizontal: -16,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    minWidth: 128,
    maxWidth: 185,
  },
  chipActive: {
    backgroundColor: COLORS.heroBg,
    borderColor: COLORS.heroBg,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipTextCol: {
    flexShrink: 1,
  },
  chipName: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  chipNameActive: {
    color: '#FFFFFF',
  },
  chipBalance: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  chipBalanceNegative: {
    color: COLORS.expense,
  },
  chipBalanceActive: {
    color: '#CBD5E1',
  },
  addChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.topupBg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.topupBorder,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  addChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.accent,
  },
});
