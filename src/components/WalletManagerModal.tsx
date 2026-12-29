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
import { WALLET_COLOR_CHOICES, WALLET_ICON_CHOICES } from '../constants/wallets';
import { IoniconName, Transaction, Wallet } from '../types/finance';
import {
  formatNumberInput,
  formatVND,
  parseNumberInput,
} from '../utils/format';
import { triggerLightHaptic, triggerSuccessHaptic } from '../utils/haptics';

interface WalletManagerModalProps {
  visible: boolean;
  startInCreateMode?: boolean;
  wallets: Wallet[];
  transactions: Transaction[];
  walletBalances: Record<string, number>;
  selectedWalletId: string;
  onClose: () => void;
  onSelectWallet: (walletId: string) => void;
  onCreateWallet: (
    wallet: Omit<Wallet, 'id' | 'createdAt'>,
    initialBalance: number
  ) => void;
  onUpdateWallet: (wallet: Wallet) => void;
  onDeleteWallet: (walletId: string, reassignToWalletId?: string) => void;
}

export const WalletManagerModal: React.FC<WalletManagerModalProps> = ({
  visible,
  startInCreateMode = false,
  wallets,
  transactions,
  walletBalances,
  selectedWalletId,
  onClose,
  onSelectWallet,
  onCreateWallet,
  onUpdateWallet,
  onDeleteWallet,
}) => {
  const [mode, setMode] = useState<'list' | 'form'>('list');
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [name, setName] = useState('');
  const [initialBalanceStr, setInitialBalanceStr] = useState('');
  const [icon, setIcon] = useState<IoniconName>('wallet-outline');
  const [colorIdx, setColorIdx] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [deletingWalletId, setDeletingWalletId] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setDeletingWalletId(null);
      setErrorMsg('');
      if (startInCreateMode) {
        openCreateForm();
      } else {
        setMode('list');
        setEditingWallet(null);
      }
    }
  }, [visible, startInCreateMode]);

  const openCreateForm = () => {
    setEditingWallet(null);
    setName('');
    setInitialBalanceStr('');
    setIcon('wallet-outline');
    setColorIdx(0);
    setErrorMsg('');
    setMode('form');
  };

  const openEditForm = (wallet: Wallet) => {
    setEditingWallet(wallet);
    setName(wallet.name);
    setInitialBalanceStr('');
    setIcon(wallet.icon);
    const foundColorIdx = WALLET_COLOR_CHOICES.findIndex(
      (c) => c.color.toLowerCase() === wallet.color.toLowerCase()
    );
    setColorIdx(foundColorIdx >= 0 ? foundColorIdx : 0);
    setErrorMsg('');
    setMode('form');
  };

  const handleSaveForm = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMsg('Vui lòng nhập tên ví (VD: Vietcombank, Tiền mặt, MoMo...)');
      return;
    }

    const palette = WALLET_COLOR_CHOICES[colorIdx] || WALLET_COLOR_CHOICES[0];
    triggerSuccessHaptic();

    if (editingWallet) {
      onUpdateWallet({
        ...editingWallet,
        name: trimmed,
        icon,
        color: palette.color,
        bgColor: palette.bgColor,
      });
    } else {
      const initialBal = parseNumberInput(initialBalanceStr);
      onCreateWallet(
        {
          name: trimmed,
          icon,
          color: palette.color,
          bgColor: palette.bgColor,
        },
        initialBal
      );
    }

    setMode('list');
    setEditingWallet(null);
  };

  const countWalletTransactions = (walletId: string) =>
    transactions.filter(
      (tx) => tx.walletId === walletId || tx.toWalletId === walletId
    ).length;

  const totalBalance = wallets.reduce(
    (sum, w) => sum + (walletBalances[w.id] || 0),
    0
  );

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
            <View style={styles.headerLeft}>
              {mode === 'form' && (
                <TouchableOpacity
                  style={styles.backBtn}
                  onPress={() => {
                    triggerLightHaptic();
                    setMode('list');
                  }}
                >
                  <Ionicons
                    name="chevron-back"
                    size={20}
                    color={COLORS.textPrimary}
                  />
                </TouchableOpacity>
              )}
              <View>
                <Text style={styles.title}>
                  {mode === 'list'
                    ? 'Quản lý các ví tiền'
                    : editingWallet
                    ? 'Chỉnh sửa ví'
                    : 'Tạo ví mới'}
                </Text>
                <Text style={styles.subtitle}>
                  {mode === 'list'
                    ? `${wallets.length} ví • Tổng ${formatVND(totalBalance)}`
                    : 'Tùy chỉnh tên, biểu tượng và màu sắc riêng'}
                </Text>
              </View>
            </View>

            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {mode === 'list' ? (
              <>
                <View style={styles.walletList}>
                  {wallets.map((wallet) => {
                    const balance = walletBalances[wallet.id] || 0;
                    const txCount = countWalletTransactions(wallet.id);
                    const isSelected = selectedWalletId === wallet.id;
                    const isConfirmingDelete = deletingWalletId === wallet.id;
                    const otherWallets = wallets.filter(
                      (w) => w.id !== wallet.id
                    );

                    return (
                      <View
                        key={wallet.id}
                        style={[
                          styles.walletCard,
                          isSelected && styles.walletCardSelected,
                        ]}
                      >
                        <TouchableOpacity
                          style={styles.walletMainRow}
                          activeOpacity={0.78}
                          onPress={() => {
                            triggerLightHaptic();
                            onSelectWallet(wallet.id);
                            onClose();
                          }}
                        >
                          <View
                            style={[
                              styles.walletIconBox,
                              { backgroundColor: wallet.bgColor },
                            ]}
                          >
                            <Ionicons
                              name={wallet.icon}
                              size={20}
                              color={wallet.color}
                            />
                          </View>

                          <View style={styles.walletInfo}>
                            <View style={styles.walletNameRow}>
                              <Text style={styles.walletName}>
                                {wallet.name}
                              </Text>
                              {isSelected && (
                                <View style={styles.activeTag}>
                                  <Text style={styles.activeTagText}>
                                    Đang xem
                                  </Text>
                                </View>
                              )}
                            </View>
                            <Text style={styles.walletMeta}>
                              {txCount} ghi chép
                            </Text>
                          </View>

                          <View style={styles.walletBalanceCol}>
                            <Text
                              style={[
                                styles.walletBalance,
                                balance < 0 && { color: COLORS.expense },
                              ]}
                            >
                              {formatVND(balance)}
                            </Text>
                          </View>
                        </TouchableOpacity>

                        <View style={styles.walletActionsBar}>
                          <TouchableOpacity
                            style={styles.smallActionBtn}
                            onPress={() => {
                              triggerLightHaptic();
                              openEditForm(wallet);
                            }}
                          >
                            <Ionicons
                              name="create-outline"
                              size={15}
                              color={COLORS.textSecondary}
                            />
                            <Text style={styles.smallActionText}>Sửa ví</Text>
                          </TouchableOpacity>

                          {wallets.length > 1 && (
                            <TouchableOpacity
                              style={styles.smallActionBtn}
                              onPress={() => {
                                triggerLightHaptic();
                                setDeletingWalletId(
                                  isConfirmingDelete ? null : wallet.id
                                );
                              }}
                            >
                              <Ionicons
                                name="trash-outline"
                                size={15}
                                color={COLORS.danger}
                              />
                              <Text
                                style={[
                                  styles.smallActionText,
                                  { color: COLORS.danger },
                                ]}
                              >
                                Xóa
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>

                        {isConfirmingDelete && (
                          <View style={styles.deleteConfirmBox}>
                            <Text style={styles.deleteConfirmText}>
                              {txCount > 0
                                ? `Ví "${wallet.name}" đang có ${txCount} ghi chép. Bạn muốn xử lý thế nào?`
                                : `Xác nhận xóa ví "${wallet.name}"?`}
                            </Text>
                            <View style={styles.deleteConfirmBtns}>
                              <TouchableOpacity
                                style={styles.cancelDeleteBtn}
                                onPress={() => setDeletingWalletId(null)}
                              >
                                <Text style={styles.cancelDeleteText}>Hủy</Text>
                              </TouchableOpacity>

                              {txCount > 0 && otherWallets.length > 0 && (
                                <TouchableOpacity
                                  style={styles.moveDeleteBtn}
                                  onPress={() => {
                                    triggerSuccessHaptic();
                                    onDeleteWallet(
                                      wallet.id,
                                      otherWallets[0].id
                                    );
                                    setDeletingWalletId(null);
                                  }}
                                >
                                  <Text style={styles.moveDeleteText}>
                                    Chuyển sang {otherWallets[0].name}
                                  </Text>
                                </TouchableOpacity>
                              )}

                              <TouchableOpacity
                                style={styles.confirmDeleteBtn}
                                onPress={() => {
                                  triggerSuccessHaptic();
                                  onDeleteWallet(wallet.id);
                                  setDeletingWalletId(null);
                                }}
                              >
                                <Text style={styles.confirmDeleteText}>
                                  {txCount > 0 ? 'Xóa cả dữ liệu' : 'Xóa ví'}
                                </Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>

                <TouchableOpacity
                  id="btn-create-new-wallet"
                  style={styles.primaryBtn}
                  activeOpacity={0.86}
                  onPress={() => {
                    triggerLightHaptic();
                    openCreateForm();
                  }}
                >
                  <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>Thêm ví tiền mới</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                {/* Preview Card */}
                <View style={styles.previewRow}>
                  <View
                    style={[
                      styles.previewIconBox,
                      {
                        backgroundColor:
                          WALLET_COLOR_CHOICES[colorIdx]?.bgColor || '#ECFDF5',
                      },
                    ]}
                  >
                    <Ionicons
                      name={icon}
                      size={24}
                      color={
                        WALLET_COLOR_CHOICES[colorIdx]?.color || '#059669'
                      }
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.previewName}>
                      {name.trim() || 'Tên ví của bạn'}
                    </Text>
                    <Text style={styles.previewSub}>
                      {editingWallet
                        ? `Số dư hiện tại: ${formatVND(
                            walletBalances[editingWallet.id] || 0
                          )}`
                        : `Số dư ban đầu: ${formatVND(
                            parseNumberInput(initialBalanceStr)
                          )}`}
                    </Text>
                  </View>
                </View>

                <Text style={styles.fieldLabel}>Tên ví</Text>
                <TextInput
                  id="input-wallet-name"
                  style={styles.textInput}
                  value={name}
                  onChangeText={(txt) => {
                    setName(txt);
                    setErrorMsg('');
                  }}
                  placeholder="VD: Vietcombank, MoMo, Tiết kiệm, Quỹ du lịch..."
                  placeholderTextColor={COLORS.textTertiary}
                  maxLength={32}
                />

                {!editingWallet && (
                  <>
                    <Text style={styles.fieldLabel}>
                      Số dư ban đầu (VNĐ - tùy chọn)
                    </Text>
                    <View style={styles.amountWrap}>
                      <TextInput
                        id="input-wallet-initial-balance"
                        style={styles.amountInput}
                        value={initialBalanceStr}
                        onChangeText={(txt) =>
                          setInitialBalanceStr(formatNumberInput(txt))
                        }
                        placeholder="0"
                        placeholderTextColor={COLORS.textTertiary}
                        keyboardType="numeric"
                      />
                      <Text style={styles.currencySuffix}>₫</Text>
                    </View>
                  </>
                )}

                {errorMsg ? (
                  <Text style={styles.errorText}>{errorMsg}</Text>
                ) : null}

                <Text style={styles.fieldLabel}>Chọn biểu tượng</Text>
                <View style={styles.iconGrid}>
                  {WALLET_ICON_CHOICES.map((ic) => {
                    const active = ic === icon;
                    const palette =
                      WALLET_COLOR_CHOICES[colorIdx] || WALLET_COLOR_CHOICES[0];
                    return (
                      <TouchableOpacity
                        key={ic}
                        style={[
                          styles.iconOption,
                          active && {
                            backgroundColor: palette.bgColor,
                            borderColor: palette.color,
                          },
                        ]}
                        onPress={() => {
                          triggerLightHaptic();
                          setIcon(ic);
                        }}
                      >
                        <Ionicons
                          name={ic}
                          size={20}
                          color={active ? palette.color : COLORS.textSecondary}
                        />
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.fieldLabel}>Chọn màu sắc</Text>
                <View style={styles.colorRow}>
                  {WALLET_COLOR_CHOICES.map((choice, idx) => {
                    const active = idx === colorIdx;
                    return (
                      <TouchableOpacity
                        key={choice.color}
                        style={[
                          styles.colorDotOuter,
                          active && { borderColor: choice.color },
                        ]}
                        onPress={() => {
                          triggerLightHaptic();
                          setColorIdx(idx);
                        }}
                      >
                        <View
                          style={[
                            styles.colorDotInner,
                            { backgroundColor: choice.color },
                          ]}
                        />
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TouchableOpacity
                  id="btn-save-wallet"
                  style={styles.primaryBtn}
                  activeOpacity={0.86}
                  onPress={handleSaveForm}
                >
                  <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>
                    {editingWallet ? 'Lưu thay đổi ví' : 'Tạo ví ngay'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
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
    alignItems: 'center',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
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
  walletList: {
    gap: 10,
    marginBottom: 18,
  },
  walletCard: {
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  walletCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#FFFFFF',
  },
  walletMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  walletIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletInfo: {
    flex: 1,
  },
  walletNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  walletName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  activeTag: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  activeTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  walletMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  walletBalanceCol: {
    alignItems: 'flex-end',
  },
  walletBalance: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  walletActionsBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 14,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  smallActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  smallActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  deleteConfirmBox: {
    marginTop: 10,
    backgroundColor: COLORS.expenseBg,
    borderRadius: 12,
    padding: 10,
  },
  deleteConfirmText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
    lineHeight: 17,
  },
  deleteConfirmBtns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  cancelDeleteBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
  },
  cancelDeleteText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  moveDeleteBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: COLORS.accent,
  },
  moveDeleteText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  confirmDeleteBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: COLORS.danger,
  },
  confirmDeleteText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 14,
    marginBottom: 16,
  },
  previewIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  previewSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginBottom: 14,
  },
  amountWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  amountInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    paddingVertical: 10,
  },
  currencySuffix: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginLeft: 6,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.danger,
    marginBottom: 12,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  iconOption: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  colorDotOuter: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDotInner: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    paddingVertical: 15,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
