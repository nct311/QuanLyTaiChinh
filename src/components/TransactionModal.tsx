import React, { useEffect, useMemo, useState } from 'react';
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
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  TOPUP_CATEGORY,
} from '../constants/categories';
import {
  Category,
  IoniconName,
  Transaction,
  TransactionType,
  Wallet,
} from '../types/finance';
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

interface TransactionModalProps {
  visible: boolean;
  initialType: TransactionType;
  editingTransaction: Transaction | null;
  customCategories: Category[];
  wallets: Wallet[];
  defaultWalletId: string;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    type: TransactionType;
    amount: number;
    categoryId: string;
    walletId: string;
    note: string;
    date: string;
  }) => void;
  onDelete?: (id: string) => void;
  onCreateCategory: (cat: Category) => void;
}

const QUICK_AMOUNTS = [
  { label: '35K', value: 35000 },
  { label: '50K', value: 50000 },
  { label: '100K', value: 100000 },
  { label: '200K', value: 200000 },
  { label: '500K', value: 500000 },
];

const CUSTOM_ICON_CHOICES: IoniconName[] = [
  'pricetag-outline',
  'paw-outline',
  'bicycle-outline',
  'airplane-outline',
  'barbell-outline',
  'construct-outline',
  'musical-notes-outline',
  'sparkles-outline',
];

const CUSTOM_COLOR_CHOICES = [
  { color: '#EA580C', bgColor: '#FFF7ED' },
  { color: '#0284C7', bgColor: '#F0F9FF' },
  { color: '#059669', bgColor: '#ECFDF5' },
  { color: '#E11D48', bgColor: '#FFF1F2' },
  { color: '#D97706', bgColor: '#FFFBEB' },
  { color: '#0D9488', bgColor: '#F0FDFA' },
];

export const TransactionModal: React.FC<TransactionModalProps> = ({
  visible,
  initialType,
  editingTransaction,
  customCategories,
  wallets,
  defaultWalletId,
  onClose,
  onSave,
  onDelete,
  onCreateCategory,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [walletId, setWalletId] = useState<string>(defaultWalletId);
  const [amountStr, setAmountStr] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(getTodayKey());
  const [categoryId, setCategoryId] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Inline custom category creator state
  const [creatingCat, setCreatingCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState<IoniconName>('pricetag-outline');
  const [newCatColorIdx, setNewCatColorIdx] = useState(0);

  const availableCategories = useMemo(() => {
    if (type === 'topup') return [TOPUP_CATEGORY];
    const base = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
    const custom = customCategories.filter((c) => c.type === type);
    return [...base, ...custom];
  }, [type, customCategories]);

  useEffect(() => {
    if (visible) {
      setErrorMsg('');
      setConfirmDelete(false);
      setCreatingCat(false);
      setNewCatName('');

      if (editingTransaction) {
        setType(editingTransaction.type);
        setWalletId(
          wallets.some((w) => w.id === editingTransaction.walletId)
            ? editingTransaction.walletId
            : wallets[0]?.id || ''
        );
        setAmountStr(formatNumberInput(String(editingTransaction.amount)));
        setNote(editingTransaction.note);
        setDate(editingTransaction.date);
        setCategoryId(editingTransaction.categoryId);
      } else {
        const startType = initialType === 'topup' ? 'expense' : initialType;
        setType(startType);
        const validWalletId = wallets.some((w) => w.id === defaultWalletId)
          ? defaultWalletId
          : wallets[0]?.id || '';
        setWalletId(validWalletId);
        setAmountStr('');
        setNote('');
        setDate(getTodayKey());
        const defaultCat =
          startType === 'expense'
            ? EXPENSE_CATEGORIES[0].id
            : INCOME_CATEGORIES[0].id;
        setCategoryId(defaultCat);
      }
    }
  }, [visible, editingTransaction, initialType, defaultWalletId, wallets]);

  const handleSwitchType = (nextType: 'expense' | 'income') => {
    triggerLightHaptic();
    setType(nextType);
    const list =
      nextType === 'expense'
        ? [...EXPENSE_CATEGORIES, ...customCategories.filter((c) => c.type === 'expense')]
        : [...INCOME_CATEGORIES, ...customCategories.filter((c) => c.type === 'income')];
    if (!list.some((c) => c.id === categoryId)) {
      setCategoryId(list[0].id);
    }
  };

  const parsedAmount = parseNumberInput(amountStr);
  const today = getTodayKey();
  const yesterday = getRelativeDateKey(-1);
  const twoDaysAgo = getRelativeDateKey(-2);

  const handleAppendZeros = () => {
    triggerLightHaptic();
    if (parsedAmount > 0 && parsedAmount < 100000000) {
      setAmountStr(formatNumberInput(String(parsedAmount * 1000)));
    }
  };

  const handleSaveNewCategory = () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    const palette = CUSTOM_COLOR_CHOICES[newCatColorIdx] || CUSTOM_COLOR_CHOICES[0];
    const created: Category = {
      id: `custom_${type}_${Date.now()}`,
      name: trimmed,
      type,
      icon: newCatIcon,
      color: palette.color,
      bgColor: palette.bgColor,
    };
    triggerSuccessHaptic();
    onCreateCategory(created);
    setCategoryId(created.id);
    setNewCatName('');
    setCreatingCat(false);
  };

  const handleSubmit = () => {
    if (parsedAmount <= 0) {
      setErrorMsg('Vui lòng nhập số tiền lớn hơn 0 ₫.');
      return;
    }
    const selectedCat = availableCategories.find((c) => c.id === categoryId);
    const cleanNote =
      note.trim() ||
      (selectedCat ? selectedCat.name : type === 'income' ? 'Khoản thu' : 'Khoản chi');

    triggerSuccessHaptic();
    onSave({
      id: editingTransaction?.id,
      type,
      amount: parsedAmount,
      categoryId: categoryId || availableCategories[0].id,
      walletId: walletId || wallets[0]?.id || 'wallet_cash',
      note: cleanNote,
      date,
    });
    onClose();
  };

  const isIncome = type === 'income';
  const isTopUp = type === 'topup';
  const accentColor = isTopUp
    ? COLORS.topup
    : isIncome
    ? COLORS.income
    : COLORS.expense;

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
            <Text style={styles.title}>
              {editingTransaction
                ? 'Chỉnh sửa ghi chép'
                : isIncome
                ? 'Ghi khoản Thu mới'
                : 'Ghi khoản Chi mới'}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {!isTopUp && (
            <View style={styles.segmentedControl}>
              <TouchableOpacity
                id="tab-select-expense"
                style={[
                  styles.segmentBtn,
                  type === 'expense' && styles.segmentExpenseActive,
                ]}
                onPress={() => handleSwitchType('expense')}
              >
                <Ionicons
                  name="arrow-up-circle"
                  size={17}
                  color={type === 'expense' ? COLORS.expense : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.segmentText,
                    type === 'expense' && { color: COLORS.expense, fontWeight: '700' },
                  ]}
                >
                  Khoản Chi (−)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                id="tab-select-income"
                style={[
                  styles.segmentBtn,
                  type === 'income' && styles.segmentIncomeActive,
                ]}
                onPress={() => handleSwitchType('income')}
              >
                <Ionicons
                  name="arrow-down-circle"
                  size={17}
                  color={type === 'income' ? COLORS.income : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.segmentText,
                    type === 'income' && { color: COLORS.income, fontWeight: '700' },
                  ]}
                >
                  Khoản Thu (+)
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Amount Section */}
            <Text style={styles.sectionLabel}>Số tiền (VNĐ)</Text>
            <View
              style={[
                styles.amountBox,
                { borderColor: parsedAmount > 0 ? accentColor : COLORS.border },
              ]}
            >
              <Text style={[styles.signPrefix, { color: accentColor }]}>
                {isIncome || isTopUp ? '+' : '−'}
              </Text>
              <TextInput
                id="input-tx-amount"
                style={[styles.amountInput, { color: accentColor }]}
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
                  style={styles.clearBtn}
                >
                  <Ionicons name="close-circle" size={18} color={COLORS.textTertiary} />
                </TouchableOpacity>
              )}
              <Text style={styles.currencyUnit}>₫</Text>
            </View>

            <View style={styles.quickHelpersRow}>
              {parsedAmount > 0 && parsedAmount < 100000 && (
                <TouchableOpacity
                  style={[styles.quickChip, styles.quickChipHighlight]}
                  onPress={handleAppendZeros}
                >
                  <Text style={styles.quickChipHighlightText}>
                    {formatNumberInput(String(parsedAmount * 1000))} ₫ (.000)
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

            {/* Wallet selector */}
            <Text style={styles.sectionLabel}>
              {isIncome
                ? 'Nhận vào ví nào?'
                : isTopUp
                ? 'Ví được nạp'
                : 'Chi từ ví nào?'}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.walletChipsRow}
            >
              {wallets.map((w) => {
                const active = w.id === walletId;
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
                      setWalletId(w.id);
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

            {/* Note: Về cái gì */}
            <Text style={styles.sectionLabel}>
              {isIncome
                ? 'Thu về cái gì? (Nội dung chi tiết)'
                : isTopUp
                ? 'Ghi chú nạp mô phỏng'
                : 'Chi về cái gì? (Nội dung chi tiết)'}
            </Text>
            <TextInput
              id="input-tx-note"
              style={styles.noteInput}
              value={note}
              onChangeText={setNote}
              placeholder={
                isIncome
                  ? 'VD: Lương tháng 12, Thưởng dự án, Bán bàn phím...'
                  : 'VD: Ăn trưa bún chả, Đổ xăng, Mua sách...'
              }
              placeholderTextColor={COLORS.textTertiary}
            />

            {/* Date: Ngày nào */}
            <Text style={styles.sectionLabel}>
              {isIncome ? 'Thu vào ngày nào?' : 'Chi vào ngày nào?'}
            </Text>
            <View style={styles.dateRow}>
              <TouchableOpacity
                style={[styles.datePill, date === today && styles.datePillActive]}
                onPress={() => {
                  triggerLightHaptic();
                  setDate(today);
                }}
              >
                <Text
                  style={[
                    styles.datePillText,
                    date === today && styles.datePillTextActive,
                  ]}
                >
                  Hôm nay
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.datePill, date === yesterday && styles.datePillActive]}
                onPress={() => {
                  triggerLightHaptic();
                  setDate(yesterday);
                }}
              >
                <Text
                  style={[
                    styles.datePillText,
                    date === yesterday && styles.datePillTextActive,
                  ]}
                >
                  Hôm qua
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.datePill, date === twoDaysAgo && styles.datePillActive]}
                onPress={() => {
                  triggerLightHaptic();
                  setDate(twoDaysAgo);
                }}
              >
                <Text
                  style={[
                    styles.datePillText,
                    date === twoDaysAgo && styles.datePillTextActive,
                  ]}
                >
                  Hôm kia
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                id="btn-open-calendar"
                style={[
                  styles.datePill,
                  styles.dateCalendarBtn,
                  date !== today &&
                    date !== yesterday &&
                    date !== twoDaysAgo &&
                    styles.datePillActive,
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
                    date !== today && date !== yesterday && date !== twoDaysAgo
                      ? '#FFFFFF'
                      : COLORS.textPrimary
                  }
                />
                <Text
                  style={[
                    styles.datePillText,
                    date !== today &&
                      date !== yesterday &&
                      date !== twoDaysAgo &&
                      styles.datePillTextActive,
                  ]}
                >
                  {formatShortDateVi(date)}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Category grid */}
            {!isTopUp && (
              <>
                <View style={styles.catHeaderRow}>
                  <Text style={styles.sectionLabel}>Danh mục phân loại</Text>
                  <TouchableOpacity
                    onPress={() => {
                      triggerLightHaptic();
                      setCreatingCat((v) => !v);
                    }}
                  >
                    <Text style={styles.addCatLink}>
                      {creatingCat ? 'Đóng' : '+ Tạo danh mục'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {creatingCat && (
                  <View style={styles.newCatCard}>
                    <TextInput
                      style={styles.newCatInput}
                      value={newCatName}
                      onChangeText={setNewCatName}
                      placeholder="Tên danh mục mới (VD: Thú cưng, Thể thao...)"
                      placeholderTextColor={COLORS.textTertiary}
                    />
                    <View style={styles.iconPickerRow}>
                      {CUSTOM_ICON_CHOICES.map((ic) => (
                        <TouchableOpacity
                          key={ic}
                          style={[
                            styles.iconChoice,
                            newCatIcon === ic && styles.iconChoiceSelected,
                          ]}
                          onPress={() => setNewCatIcon(ic)}
                        >
                          <Ionicons
                            name={ic}
                            size={18}
                            color={
                              newCatIcon === ic ? '#FFFFFF' : COLORS.textSecondary
                            }
                          />
                        </TouchableOpacity>
                      ))}
                    </View>
                    <View style={styles.colorPickerRow}>
                      {CUSTOM_COLOR_CHOICES.map((pal, idx) => (
                        <TouchableOpacity
                          key={pal.color}
                          style={[
                            styles.colorDot,
                            { backgroundColor: pal.color },
                            newCatColorIdx === idx && styles.colorDotSelected,
                          ]}
                          onPress={() => setNewCatColorIdx(idx)}
                        />
                      ))}
                      <TouchableOpacity
                        style={styles.saveNewCatBtn}
                        onPress={handleSaveNewCategory}
                      >
                        <Text style={styles.saveNewCatText}>Thêm</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                <View style={styles.categoryGrid}>
                  {availableCategories.map((cat) => {
                    const selected = cat.id === categoryId;
                    return (
                      <TouchableOpacity
                        key={cat.id}
                        style={[
                          styles.categoryItem,
                          selected && {
                            borderColor: cat.color,
                            backgroundColor: cat.bgColor,
                          },
                        ]}
                        onPress={() => {
                          triggerLightHaptic();
                          setCategoryId(cat.id);
                        }}
                      >
                        <View
                          style={[
                            styles.catIconBadge,
                            { backgroundColor: selected ? cat.color : cat.bgColor },
                          ]}
                        >
                          <Ionicons
                            name={cat.icon}
                            size={18}
                            color={selected ? '#FFFFFF' : cat.color}
                          />
                        </View>
                        <Text
                          style={[
                            styles.catName,
                            selected && { color: cat.color, fontWeight: '700' },
                          ]}
                          numberOfLines={1}
                        >
                          {cat.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            {editingTransaction && onDelete && (
              <View style={styles.deleteSection}>
                {!confirmDelete ? (
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => {
                      triggerLightHaptic();
                      setConfirmDelete(true);
                    }}
                  >
                    <Ionicons name="trash-outline" size={17} color={COLORS.danger} />
                    <Text style={styles.deleteBtnText}>Xóa ghi chép này</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.confirmDeleteRow}>
                    <TouchableOpacity
                      style={styles.cancelDeleteBtn}
                      onPress={() => setConfirmDelete(false)}
                    >
                      <Text style={styles.cancelDeleteText}>Giữ lại</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.confirmDeleteBtn}
                      onPress={() => {
                        triggerSuccessHaptic();
                        onDelete(editingTransaction.id);
                        onClose();
                      }}
                    >
                      <Text style={styles.confirmDeleteText}>Xác nhận xóa</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
          </ScrollView>

          <View style={styles.pinnedFooter}>
            <TouchableOpacity
              id="btn-save-transaction"
              style={[styles.saveBtn, { backgroundColor: accentColor }]}
              activeOpacity={0.88}
              onPress={handleSubmit}
            >
              <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
              <Text style={styles.saveBtnText}>
                {editingTransaction
                  ? 'Lưu thay đổi'
                  : isIncome
                  ? `Lưu khoản Thu ${parsedAmount > 0 ? formatVND(parsedAmount) : ''}`
                  : `Lưu khoản Chi ${parsedAmount > 0 ? formatVND(parsedAmount) : ''}`}
              </Text>
            </TouchableOpacity>
          </View>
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
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 11,
  },
  segmentExpenseActive: {
    backgroundColor: COLORS.surface,
  },
  segmentIncomeActive: {
    backgroundColor: COLORS.surface,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  signPrefix: {
    fontSize: 24,
    fontWeight: '800',
    marginRight: 6,
  },
  amountInput: {
    flex: 1,
    fontSize: 28,
    fontWeight: '800',
    paddingVertical: 12,
  },
  clearBtn: {
    padding: 6,
  },
  currencyUnit: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginLeft: 4,
  },
  quickHelpersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 16,
  },
  quickChip: {
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickChipHighlight: {
    backgroundColor: COLORS.topupBg,
    borderColor: COLORS.topupBorder,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  quickChipHighlightText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.accent,
  },
  errorText: {
    fontSize: 13,
    color: COLORS.danger,
    fontWeight: '600',
    marginBottom: 12,
  },
  walletChipsRow: {
    gap: 8,
    paddingBottom: 14,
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
  dateRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  datePill: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dateCalendarBtn: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  datePillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  datePillText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  datePillTextActive: {
    color: '#FFFFFF',
  },
  catHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addCatLink: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.accent,
    marginBottom: 8,
  },
  newCatCard: {
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 14,
  },
  newCatInput: {
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  iconPickerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  iconChoice: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconChoiceSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  colorPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  colorDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  colorDotSelected: {
    borderWidth: 3,
    borderColor: COLORS.primary,
  },
  saveNewCatBtn: {
    marginLeft: 'auto',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  saveNewCatText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  categoryItem: {
    width: '31%',
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  catIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  catName: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  pinnedFooter: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 16,
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  deleteSection: {
    marginTop: 14,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
  },
  deleteBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.danger,
  },
  confirmDeleteRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelDeleteBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
  },
  cancelDeleteText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  confirmDeleteBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
  },
  confirmDeleteText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
