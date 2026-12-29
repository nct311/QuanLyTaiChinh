import React, { useState, useEffect } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { Wallet } from '../types/finance';
import {
  formatNumberInput,
  formatShortDateVi,
  formatVND,
  getRelativeDateKey,
  getTodayKey,
  parseNumberInput,
} from '../utils/format';
import { triggerLightHaptic, triggerSuccessHaptic } from '../utils/haptics';
import { CalendarPickerModal } from './CalendarPickerModal';

interface TopUpModalProps {
  visible: boolean;
  wallets: Wallet[];
  walletBalances: Record<string, number>;
  defaultWalletId: string;
  onClose: () => void;
  onConfirmTopUp: (
    amount: number,
    note: string,
    date: string,
    walletId: string
  ) => void;
  onResetAllData: () => void;
}

const PRESET_AMOUNTS = [
  { label: '+500K', value: 500000 },
  { label: '+1 Triệu', value: 1000000 },
  { label: '+2 Triệu', value: 2000000 },
  { label: '+5 Triệu', value: 5000000 },
  { label: '+10 Triệu', value: 10000000 },
  { label: '+20 Triệu', value: 20000000 },
];

export const TopUpModal: React.FC<TopUpModalProps> = ({
  visible,
  wallets,
  walletBalances,
  defaultWalletId,
  onClose,
  onConfirmTopUp,
  onResetAllData,
}) => {
  const [selectedWalletId, setSelectedWalletId] = useState(defaultWalletId);
  const [amountStr, setAmountStr] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(getTodayKey());
  const [showCalendar, setShowCalendar] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (visible) {
      const validWallet =
        wallets.find((w) => w.id === defaultWalletId)?.id ||
        wallets[0]?.id ||
        '';
      setSelectedWalletId(validWallet);
      setAmountStr('');
      setNote('');
      setDate(getTodayKey());
      setConfirmReset(false);
      setErrorMsg('');
    }
  }, [visible, defaultWalletId, wallets]);

  const currentWallet = wallets.find((w) => w.id === selectedWalletId) || wallets[0];
  const currentBalance = currentWallet ? walletBalances[currentWallet.id] || 0 : 0;
  const parsedAmount = parseNumberInput(amountStr);
  const today = getTodayKey();
  const yesterday = getRelativeDateKey(-1);

  const handleAddPreset = (val: number) => {
    triggerLightHaptic();
    const next = parsedAmount + val;
    setAmountStr(formatNumberInput(String(next)));
    setErrorMsg('');
  };

  const handleSave = () => {
    if (parsedAmount <= 0) {
      setErrorMsg('Vui lòng nhập hoặc chọn số tiền cần nạp mô phỏng.');
      return;
    }
    triggerSuccessHaptic();
    const cleanNote =
      note.trim() ||
      `Nạp thêm số dư mô phỏng vào ${currentWallet?.name || 'ví'}`;
    onConfirmTopUp(
      parsedAmount,
      cleanNote,
      date,
      currentWallet?.id || wallets[0]?.id
    );
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdropTap} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handleBar} />

          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Nạp tiền mô phỏng</Text>
              <Text style={styles.subtitle}>
                Tạo vốn số dư trong app để ghi chép thu chi
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.fieldLabel}>Chọn ví muốn nạp</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.walletChipRow}
            >
              {wallets.map((w) => {
                const active = w.id === selectedWalletId;
                return (
                  <TouchableOpacity
                    key={w.id}
                    style={[
                      styles.walletChip,
                      active && {
                        borderColor: w.color,
                        backgroundColor: w.bgColor,
                      },
                    ]}
                    onPress={() => {
                      triggerLightHaptic();
                      setSelectedWalletId(w.id);
                    }}
                  >
                    <Ionicons name={w.icon} size={15} color={w.color} />
                    <Text
                      style={[
                        styles.walletChipText,
                        active && { color: w.color, fontWeight: '700' },
                      ]}
                    >
                      {w.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.previewBox}>
              <View style={styles.previewCol}>
                <Text style={styles.previewLabel}>
                  Số dư {currentWallet?.name || 'ví'}
                </Text>
                <Text style={styles.previewValue}>{formatVND(currentBalance)}</Text>
              </View>
              <Ionicons name="arrow-forward" size={18} color={COLORS.accent} />
              <View style={[styles.previewCol, { alignItems: 'flex-end' }]}>
                <Text style={styles.previewLabel}>Số dư sau khi nạp</Text>
                <Text style={[styles.previewValue, { color: COLORS.accent }]}>
                  {formatVND(currentBalance + parsedAmount)}
                </Text>
              </View>
            </View>

            <Text style={styles.fieldLabel}>Chọn nhanh mệnh giá cộng thêm</Text>
            <View style={styles.presetGrid}>
              {PRESET_AMOUNTS.map((preset) => (
                <TouchableOpacity
                  key={preset.value}
                  style={styles.presetChip}
                  onPress={() => handleAddPreset(preset.value)}
                >
                  <Text style={styles.presetText}>{preset.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldLabel}>Hoặc nhập số tiền tùy ý (VNĐ)</Text>
            <View style={styles.amountInputWrap}>
              <TextInput
                id="input-topup-amount"
                style={styles.amountInput}
                value={amountStr}
                onChangeText={(txt) => {
                  setAmountStr(formatNumberInput(txt));
                  setErrorMsg('');
                }}
                placeholder="0"
                placeholderTextColor={COLORS.textTertiary}
                keyboardType="numeric"
              />
              {amountStr.length > 0 && (
                <TouchableOpacity
                  onPress={() => setAmountStr('')}
                  style={styles.clearAmountBtn}
                >
                  <Ionicons name="close-circle" size={18} color={COLORS.textTertiary} />
                </TouchableOpacity>
              )}
              <Text style={styles.currencySuffix}>₫</Text>
            </View>

            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

            <Text style={styles.fieldLabel}>Ngày nạp vào sổ</Text>
            <View style={styles.dateChipsRow}>
              <TouchableOpacity
                style={[styles.dateChip, date === today && styles.dateChipActive]}
                onPress={() => {
                  triggerLightHaptic();
                  setDate(today);
                }}
              >
                <Text
                  style={[
                    styles.dateChipText,
                    date === today && styles.dateChipTextActive,
                  ]}
                >
                  Hôm nay
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.dateChip, date === yesterday && styles.dateChipActive]}
                onPress={() => {
                  triggerLightHaptic();
                  setDate(yesterday);
                }}
              >
                <Text
                  style={[
                    styles.dateChipText,
                    date === yesterday && styles.dateChipTextActive,
                  ]}
                >
                  Hôm qua
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.dateChip,
                  styles.calendarTrigger,
                  date !== today && date !== yesterday && styles.dateChipActive,
                ]}
                onPress={() => {
                  triggerLightHaptic();
                  setShowCalendar(true);
                }}
              >
                <Ionicons
                  name="calendar-outline"
                  size={15}
                  color={
                    date !== today && date !== yesterday
                      ? '#FFFFFF'
                      : COLORS.textPrimary
                  }
                />
                <Text
                  style={[
                    styles.dateChipText,
                    date !== today && date !== yesterday && styles.dateChipTextActive,
                  ]}
                >
                  {formatShortDateVi(date)}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Ghi chú nguồn nạp (tùy chọn)</Text>
            <TextInput
              id="input-topup-note"
              style={styles.noteInput}
              value={note}
              onChangeText={setNote}
              placeholder="VD: Số dư đầu tháng, Tiền mặt trong ví..."
              placeholderTextColor={COLORS.textTertiary}
            />

            <TouchableOpacity
              id="btn-confirm-topup"
              style={styles.submitBtn}
              activeOpacity={0.88}
              onPress={handleSave}
            >
              <Ionicons name="wallet-outline" size={19} color="#FFFFFF" />
              <Text style={styles.submitBtnText}>
                Nạp {parsedAmount > 0 ? formatVND(parsedAmount) : 'vào ví mô phỏng'}
              </Text>
            </TouchableOpacity>

            <View style={styles.resetZone}>
              {!confirmReset ? (
                <TouchableOpacity
                  style={styles.resetTrigger}
                  onPress={() => {
                    triggerLightHaptic();
                    setConfirmReset(true);
                  }}
                >
                  <Ionicons name="refresh-outline" size={15} color={COLORS.textSecondary} />
                  <Text style={styles.resetTriggerText}>
                    Xóa toàn bộ ghi chép mẫu để bắt đầu sổ mới (0 ₫)
                  </Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.resetConfirmBox}>
                  <Text style={styles.resetConfirmTitle}>
                    Xóa toàn bộ lịch sử thu chi & đặt số dư về 0 ₫?
                  </Text>
                  <View style={styles.resetConfirmBtns}>
                    <TouchableOpacity
                      style={styles.cancelResetBtn}
                      onPress={() => setConfirmReset(false)}
                    >
                      <Text style={styles.cancelResetText}>Hủy</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.confirmResetBtn}
                      onPress={() => {
                        triggerSuccessHaptic();
                        onResetAllData();
                        onClose();
                      }}
                    >
                      <Text style={styles.confirmResetText}>Xác nhận đặt lại 0 ₫</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          </ScrollView>
        </View>

        <CalendarPickerModal
          visible={showCalendar}
          selectedDate={date}
          onSelectDate={setDate}
          onClose={() => setShowCalendar(false)}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: COLORS.overlay,
  },
  backdropTap: {
    flex: 1,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 34 : 24,
    maxHeight: '90%',
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.topupBg,
    borderWidth: 1,
    borderColor: COLORS.topupBorder,
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  walletChipRow: {
    gap: 8,
    paddingBottom: 12,
  },
  walletChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  walletChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  previewCol: {
    flex: 1,
  },
  previewLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 3,
  },
  previewValue: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  presetChip: {
    width: '31%',
    flexGrow: 1,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  presetText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.accent,
  },
  amountInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  amountInput: {
    flex: 1,
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.textPrimary,
    paddingVertical: 12,
  },
  clearAmountBtn: {
    padding: 6,
  },
  currencySuffix: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginLeft: 4,
  },
  errorText: {
    fontSize: 13,
    color: COLORS.danger,
    fontWeight: '600',
    marginBottom: 12,
  },
  dateChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  dateChip: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  calendarTrigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dateChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  dateChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  dateChipTextActive: {
    color: '#FFFFFF',
  },
  noteInput: {
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginBottom: 18,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.accent,
    borderRadius: 16,
    paddingVertical: 15,
  },
  submitBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  resetZone: {
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  resetTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  resetTriggerText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  resetConfirmBox: {
    backgroundColor: COLORS.expenseBg,
    borderRadius: 14,
    padding: 12,
  },
  resetConfirmTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 10,
  },
  resetConfirmBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  cancelResetBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  cancelResetText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  confirmResetBtn: {
    flex: 1.4,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
  },
  confirmResetText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
