import React, { useEffect, useState } from 'react';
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
import { Transaction, Wallet } from '../types/finance';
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

interface TransferModalProps {
  visible: boolean;
  wallets: Wallet[];
  walletBalances: Record<string, number>;
  defaultFromWalletId?: string;
  editingTransfer?: Transaction | null;
  onClose: () => void;
  onConfirmTransfer: (data: {
    id?: string;
    fromWalletId: string;
    toWalletId: string;
    amount: number;
    note: string;
    date: string;
  }) => void;
  onDeleteTransfer?: (id: string) => void;
}

const QUICK_AMOUNTS = [
  { label: '200K', value: 200000 },
  { label: '500K', value: 500000 },
  { label: '1 Triệu', value: 1000000 },
  { label: '2 Triệu', value: 2000000 },
  { label: '5 Triệu', value: 5000000 },
];

export const TransferModal: React.FC<TransferModalProps> = ({
  visible,
  wallets,
  walletBalances,
  defaultFromWalletId,
  editingTransfer,
  onClose,
  onConfirmTransfer,
  onDeleteTransfer,
}) => {
  const [fromWalletId, setFromWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(getTodayKey());
  const [showCalendar, setShowCalendar] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (visible && wallets.length >= 2) {
      setErrorMsg('');
      if (editingTransfer) {
        setFromWalletId(editingTransfer.walletId);
        setToWalletId(editingTransfer.toWalletId || wallets[1].id);
        setAmountStr(formatNumberInput(String(editingTransfer.amount)));
        setNote(editingTransfer.note);
        setDate(editingTransfer.date);
      } else {
        const startFrom =
          defaultFromWalletId &&
          defaultFromWalletId !== 'all' &&
          wallets.some((w) => w.id === defaultFromWalletId)
            ? defaultFromWalletId
            : wallets[0].id;
        const startTo =
          wallets.find((w) => w.id !== startFrom)?.id || wallets[1].id;
        setFromWalletId(startFrom);
        setToWalletId(startTo);
        setAmountStr('');
        setNote('');
        setDate(getTodayKey());
      }
    }
  }, [visible, wallets, defaultFromWalletId, editingTransfer]);

  const parsedAmount = parseNumberInput(amountStr);
  const today = getTodayKey();
  const yesterday = getRelativeDateKey(-1);

  const fromWallet = wallets.find((w) => w.id === fromWalletId);
  const toWallet = wallets.find((w) => w.id === toWalletId);

  const handleSwap = () => {
    triggerLightHaptic();
    setFromWalletId(toWalletId);
    setToWalletId(fromWalletId);
    setErrorMsg('');
  };

  const handleAppendZeros = () => {
    triggerLightHaptic();
    if (parsedAmount > 0 && parsedAmount < 100000000) {
      setAmountStr(formatNumberInput(String(parsedAmount * 1000)));
    }
  };

  const handleSubmit = () => {
    if (!fromWalletId || !toWalletId || fromWalletId === toWalletId) {
      setErrorMsg('Vui lòng chọn 2 ví khác nhau để chuyển tiền.');
      return;
    }
    if (parsedAmount <= 0) {
      setErrorMsg('Vui lòng nhập số tiền cần chuyển lớn hơn 0 ₫.');
      return;
    }

    triggerSuccessHaptic();
    const fallbackNote = `Chuyển từ ${fromWallet?.name || 'Ví'} sang ${
      toWallet?.name || 'Ví'
    }`;
    onConfirmTransfer({
      id: editingTransfer?.id,
      fromWalletId,
      toWalletId,
      amount: parsedAmount,
      note: note.trim() || fallbackNote,
      date,
    });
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
              <Text style={styles.title}>
                {editingTransfer ? 'Sửa giao dịch chuyển ví' : 'Chuyển tiền giữa các ví'}
              </Text>
              <Text style={styles.subtitle}>
                Không làm thay đổi tổng tài sản của bạn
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
            {/* From Wallet */}
            <Text style={styles.fieldLabel}>Từ ví nguồn</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.walletChipRow}
            >
              {wallets.map((w) => {
                const active = w.id === fromWalletId;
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
                      setFromWalletId(w.id);
                      if (w.id === toWalletId) {
                        const alt = wallets.find((x) => x.id !== w.id);
                        if (alt) setToWalletId(alt.id);
                      }
                      setErrorMsg('');
                    }}
                  >
                    <Ionicons name={w.icon} size={15} color={w.color} />
                    <View>
                      <Text
                        style={[
                          styles.walletChipName,
                          active && { color: w.color },
                        ]}
                      >
                        {w.name}
                      </Text>
                      <Text style={styles.walletChipBal}>
                        {formatVND(walletBalances[w.id] || 0)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Swap Button */}
            <View style={styles.swapRow}>
              <View style={styles.swapLine} />
              <TouchableOpacity
                style={styles.swapBtn}
                onPress={handleSwap}
                accessibilityLabel="Đảo chiều hai ví"
              >
                <Ionicons name="swap-vertical" size={16} color="#6366F1" />
                <Text style={styles.swapBtnText}>Đảo chiều</Text>
              </TouchableOpacity>
              <View style={styles.swapLine} />
            </View>

            {/* To Wallet */}
            <Text style={styles.fieldLabel}>Đến ví đích</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.walletChipRow}
            >
              {wallets.map((w) => {
                const active = w.id === toWalletId;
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
                      setToWalletId(w.id);
                      if (w.id === fromWalletId) {
                        const alt = wallets.find((x) => x.id !== w.id);
                        if (alt) setFromWalletId(alt.id);
                      }
                      setErrorMsg('');
                    }}
                  >
                    <Ionicons name={w.icon} size={15} color={w.color} />
                    <View>
                      <Text
                        style={[
                          styles.walletChipName,
                          active && { color: w.color },
                        ]}
                      >
                        {w.name}
                      </Text>
                      <Text style={styles.walletChipBal}>
                        {formatVND(walletBalances[w.id] || 0)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Amount */}
            <Text style={styles.fieldLabel}>Số tiền chuyển (VNĐ)</Text>
            <View style={styles.amountInputWrap}>
              <Ionicons name="swap-horizontal" size={20} color="#6366F1" />
              <TextInput
                id="input-transfer-amount"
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
                <TouchableOpacity onPress={() => setAmountStr('')}>
                  <Ionicons
                    name="close-circle"
                    size={18}
                    color={COLORS.textTertiary}
                  />
                </TouchableOpacity>
              )}
              <Text style={styles.currencySuffix}>₫</Text>
            </View>

            <View style={styles.quickRow}>
              {parsedAmount > 0 && parsedAmount < 100000 && (
                <TouchableOpacity
                  style={[styles.quickChip, styles.quickChipHighlight]}
                  onPress={handleAppendZeros}
                >
                  <Text style={styles.quickChipHighlightText}>
                    {formatNumberInput(String(parsedAmount * 1000))} ₫
                  </Text>
                </TouchableOpacity>
              )}
              {QUICK_AMOUNTS.map((item) => (
                <TouchableOpacity
                  key={item.value}
                  style={styles.quickChip}
                  onPress={() => {
                    triggerLightHaptic();
                    setAmountStr(formatNumberInput(String(item.value)));
                    setErrorMsg('');
                  }}
                >
                  <Text style={styles.quickChipText}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

            {/* Date */}
            <Text style={styles.fieldLabel}>Ngày chuyển</Text>
            <View style={styles.dateRow}>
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
                style={[
                  styles.dateChip,
                  date === yesterday && styles.dateChipActive,
                ]}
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
                  styles.calendarChip,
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
                    date !== today &&
                      date !== yesterday &&
                      styles.dateChipTextActive,
                  ]}
                >
                  {formatShortDateVi(date)}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Note */}
            <Text style={styles.fieldLabel}>Ghi chú (tùy chọn)</Text>
            <TextInput
              id="input-transfer-note"
              style={styles.noteInput}
              value={note}
              onChangeText={setNote}
              placeholder="VD: Rút tiền mặt ATM, Nạp ví MoMo..."
              placeholderTextColor={COLORS.textTertiary}
            />

            <TouchableOpacity
              id="btn-confirm-transfer"
              style={styles.submitBtn}
              activeOpacity={0.86}
              onPress={handleSubmit}
            >
              <Ionicons name="swap-horizontal" size={19} color="#FFFFFF" />
              <Text style={styles.submitBtnText}>
                {editingTransfer
                  ? 'Lưu thay đổi'
                  : `Chuyển ${parsedAmount > 0 ? formatVND(parsedAmount) : 'tiền'}`}
              </Text>
            </TouchableOpacity>

            {editingTransfer && onDeleteTransfer && (
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => {
                  triggerSuccessHaptic();
                  onDeleteTransfer(editingTransfer.id);
                  onClose();
                }}
              >
                <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
                <Text style={styles.deleteBtnText}>Xóa giao dịch chuyển này</Text>
              </TouchableOpacity>
            )}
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
    maxHeight: '92%',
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
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 12,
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
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  walletChipRow: {
    gap: 8,
    paddingBottom: 4,
    marginBottom: 10,
  },
  walletChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  walletChipName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  walletChipBal: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  swapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 4,
    marginBottom: 10,
  },
  swapLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.divider,
  },
  swapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  swapBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4F46E5',
  },
  amountInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: '#C7D2FE',
    borderRadius: 16,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  amountInput: {
    flex: 1,
    fontSize: 24,
    fontWeight: '800',
    color: '#4F46E5',
    paddingVertical: 11,
  },
  currencySuffix: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 14,
  },
  quickChip: {
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
  },
  quickChipHighlight: {
    backgroundColor: '#EEF2FF',
    borderColor: '#C7D2FE',
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  quickChipHighlightText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4F46E5',
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.danger,
    marginBottom: 12,
  },
  dateRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  dateChip: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  calendarChip: {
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
    marginBottom: 16,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#4F46E5',
    borderRadius: 16,
    paddingVertical: 15,
  },
  submitBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 10,
  },
  deleteBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.danger,
  },
});
