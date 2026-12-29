import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';

import { COLORS, SHADOWS } from './src/constants/theme';
import { ALL_WALLETS_ID, DEFAULT_WALLET_ID } from './src/constants/wallets';
import {
  Category,
  Transaction,
  TransactionType,
  Wallet,
} from './src/types/finance';
import {
  loadCustomCategories,
  loadSelectedWalletId,
  loadTransactions,
  loadWallets,
  saveCustomCategories,
  saveSelectedWalletId,
  saveTransactions,
  saveWallets,
} from './src/storage/financeStorage';
import {
  computeSummary,
  computeWalletBalances,
  formatMonthLabelVi,
  getMonthKey,
  getTodayKey,
  groupTransactionsByDay,
  shiftMonthKey,
  transactionBelongsToWallet,
} from './src/utils/format';
import { triggerLightHaptic } from './src/utils/haptics';
import { BalanceCard } from './src/components/BalanceCard';
import { WalletSwitcher } from './src/components/WalletSwitcher';
import { WalletManagerModal } from './src/components/WalletManagerModal';
import { TransferModal } from './src/components/TransferModal';
import { TopUpModal } from './src/components/TopUpModal';
import { TransactionModal } from './src/components/TransactionModal';
import { TransactionList } from './src/components/TransactionList';
import { CategorySummaryView } from './src/components/CategorySummaryView';

type FilterType = 'all' | 'expense' | 'income' | 'topup' | 'transfer';
type ActiveTab = 'ledger' | 'categories';

function MainScreen() {
  const { width } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === 'web' && width > 520;

  const [loading, setLoading] = useState(true);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [selectedWalletId, setSelectedWalletId] = useState<string>(ALL_WALLETS_ID);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [customCategories, setCustomCategories] = useState<Category[]>([]);

  // Navigation & Filters
  const [activeTab, setActiveTab] = useState<ActiveTab>('ledger');
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    getMonthKey(getTodayKey())
  );
  const [showAllMonths, setShowAllMonths] = useState<boolean>(false);
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals
  const [walletManagerVisible, setWalletManagerVisible] = useState(false);
  const [walletManagerCreateMode, setWalletManagerCreateMode] = useState(false);
  const [transferVisible, setTransferVisible] = useState(false);
  const [editingTransfer, setEditingTransfer] = useState<Transaction | null>(null);
  const [topUpVisible, setTopUpVisible] = useState(false);
  const [txModalVisible, setTxModalVisible] = useState(false);
  const [txModalInitialType, setTxModalInitialType] =
    useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletedTx, setDeletedTx] = useState<Transaction | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      const loadedWallets = await loadWallets();
      const fallbackWalletId = loadedWallets[0]?.id || DEFAULT_WALLET_ID;
      const [loadedTx, loadedCats, savedWalletId] = await Promise.all([
        loadTransactions(fallbackWalletId),
        loadCustomCategories(),
        loadSelectedWalletId(),
      ]);

      const validSelected =
        savedWalletId === ALL_WALLETS_ID ||
        loadedWallets.some((w) => w.id === savedWalletId)
          ? savedWalletId
          : ALL_WALLETS_ID;

      setWallets(loadedWallets);
      setSelectedWalletId(validSelected);
      setTransactions(loadedTx);
      setCustomCategories(loadedCats);
      setLoading(false);
    })();
  }, []);

  const activeWallet = useMemo(
    () =>
      selectedWalletId === ALL_WALLETS_ID
        ? null
        : wallets.find((w) => w.id === selectedWalletId) || null,
    [wallets, selectedWalletId]
  );

  const defaultActionWalletId = useMemo(
    () =>
      selectedWalletId !== ALL_WALLETS_ID &&
      wallets.some((w) => w.id === selectedWalletId)
        ? selectedWalletId
        : wallets[0]?.id || DEFAULT_WALLET_ID,
    [selectedWalletId, wallets]
  );

  // Per-wallet balances
  const walletBalances = useMemo(
    () =>
      computeWalletBalances(
        transactions,
        wallets.map((w) => w.id)
      ),
    [transactions, wallets]
  );

  const totalAllBalance = useMemo(
    () => computeSummary(transactions, ALL_WALLETS_ID).balance,
    [transactions]
  );

  // Summary for active wallet (or all wallets combined)
  const overallSummary = useMemo(
    () => computeSummary(transactions, selectedWalletId),
    [transactions, selectedWalletId]
  );

  // Transactions filtered by selected wallet
  const walletTransactions = useMemo(
    () =>
      transactions.filter((tx) =>
        transactionBelongsToWallet(tx, selectedWalletId)
      ),
    [transactions, selectedWalletId]
  );

  // Period-filtered transactions (by month or all time)
  const periodTransactions = useMemo(() => {
    if (showAllMonths) return walletTransactions;
    return walletTransactions.filter(
      (tx) => getMonthKey(tx.date) === selectedMonth
    );
  }, [walletTransactions, showAllMonths, selectedMonth]);

  // Filtered by type & search note for ledger view
  const visibleTransactions = useMemo(() => {
    return periodTransactions.filter((tx) => {
      if (filterType !== 'all' && tx.type !== filterType) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return tx.note.toLowerCase().includes(q);
      }
      return true;
    });
  }, [periodTransactions, filterType, searchQuery]);

  const dayGroups = useMemo(
    () => groupTransactionsByDay(visibleTransactions, selectedWalletId),
    [visibleTransactions, selectedWalletId]
  );

  const persistTransactions = useCallback((next: Transaction[]) => {
    setTransactions(next);
    saveTransactions(next).catch(() => {});
  }, []);

  const persistWallets = useCallback((next: Wallet[]) => {
    setWallets(next);
    saveWallets(next).catch(() => {});
  }, []);

  const handleSelectWallet = useCallback((walletId: string) => {
    setSelectedWalletId(walletId);
    saveSelectedWalletId(walletId).catch(() => {});
  }, []);

  const handleCreateWallet = useCallback(
    (walletData: Omit<Wallet, 'id' | 'createdAt'>, initialBalance: number) => {
      const created: Wallet = {
        ...walletData,
        id: `wallet_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        createdAt: Date.now(),
      };
      const nextWallets = [...wallets, created];
      persistWallets(nextWallets);

      if (initialBalance > 0) {
        const initTx: Transaction = {
          id: `topup_init_${Date.now()}`,
          type: 'topup',
          amount: initialBalance,
          categoryId: 'topup_wallet',
          walletId: created.id,
          note: `Số dư ban đầu ví ${created.name}`,
          date: getTodayKey(),
          createdAt: Date.now(),
        };
        persistTransactions([initTx, ...transactions]);
      }

      handleSelectWallet(created.id);
    },
    [wallets, transactions, persistWallets, persistTransactions, handleSelectWallet]
  );

  const handleUpdateWallet = useCallback(
    (updated: Wallet) => {
      const next = wallets.map((w) => (w.id === updated.id ? updated : w));
      persistWallets(next);
    },
    [wallets, persistWallets]
  );

  const handleDeleteWallet = useCallback(
    (walletId: string, reassignToWalletId?: string) => {
      if (wallets.length <= 1) return;
      const nextWallets = wallets.filter((w) => w.id !== walletId);
      persistWallets(nextWallets);

      if (reassignToWalletId) {
        const nextTx = transactions
          .map((tx) => {
            let nextWalletId = tx.walletId === walletId ? reassignToWalletId : tx.walletId;
            let nextToWalletId =
              tx.toWalletId === walletId ? reassignToWalletId : tx.toWalletId;
            return {
              ...tx,
              walletId: nextWalletId,
              toWalletId: nextToWalletId,
            };
          })
          .filter(
            (tx) => !(tx.type === 'transfer' && tx.walletId === tx.toWalletId)
          );
        persistTransactions(nextTx);
      } else {
        const nextTx = transactions.filter(
          (tx) => tx.walletId !== walletId && tx.toWalletId !== walletId
        );
        persistTransactions(nextTx);
      }

      if (selectedWalletId === walletId) {
        handleSelectWallet(ALL_WALLETS_ID);
      }
    },
    [
      wallets,
      transactions,
      selectedWalletId,
      persistWallets,
      persistTransactions,
      handleSelectWallet,
    ]
  );

  const handleConfirmTopUp = useCallback(
    (amount: number, note: string, date: string, walletId: string) => {
      const newTx: Transaction = {
        id: `topup_${Date.now()}`,
        type: 'topup',
        amount,
        categoryId: 'topup_wallet',
        walletId: walletId || defaultActionWalletId,
        note,
        date,
        createdAt: Date.now(),
      };
      persistTransactions([newTx, ...transactions]);
      if (!showAllMonths && getMonthKey(date) !== selectedMonth) {
        setSelectedMonth(getMonthKey(date));
      }
    },
    [
      transactions,
      persistTransactions,
      showAllMonths,
      selectedMonth,
      defaultActionWalletId,
    ]
  );

  const handleConfirmTransfer = useCallback(
    (data: {
      id?: string;
      fromWalletId: string;
      toWalletId: string;
      amount: number;
      note: string;
      date: string;
    }) => {
      if (data.id) {
        const updated = transactions.map((tx) =>
          tx.id === data.id
            ? {
                ...tx,
                walletId: data.fromWalletId,
                toWalletId: data.toWalletId,
                amount: data.amount,
                note: data.note,
                date: data.date,
              }
            : tx
        );
        persistTransactions(updated);
      } else {
        const created: Transaction = {
          id: `transfer_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          type: 'transfer',
          amount: data.amount,
          categoryId: 'transfer_wallet',
          walletId: data.fromWalletId,
          toWalletId: data.toWalletId,
          note: data.note,
          date: data.date,
          createdAt: Date.now(),
        };
        persistTransactions([created, ...transactions]);
      }

      if (!showAllMonths && getMonthKey(data.date) !== selectedMonth) {
        setSelectedMonth(getMonthKey(data.date));
      }
    },
    [transactions, persistTransactions, showAllMonths, selectedMonth]
  );

  const handleSaveTransaction = useCallback(
    (data: {
      id?: string;
      type: TransactionType;
      amount: number;
      categoryId: string;
      walletId: string;
      note: string;
      date: string;
    }) => {
      if (data.id) {
        const updated = transactions.map((tx) =>
          tx.id === data.id
            ? {
                ...tx,
                type: data.type,
                amount: data.amount,
                categoryId: data.categoryId,
                walletId: data.walletId,
                note: data.note,
                date: data.date,
              }
            : tx
        );
        persistTransactions(updated);
      } else {
        const created: Transaction = {
          id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          type: data.type,
          amount: data.amount,
          categoryId: data.categoryId,
          walletId: data.walletId,
          note: data.note,
          date: data.date,
          createdAt: Date.now(),
        };
        persistTransactions([created, ...transactions]);
      }

      if (!showAllMonths && getMonthKey(data.date) !== selectedMonth) {
        setSelectedMonth(getMonthKey(data.date));
      }
    },
    [transactions, persistTransactions, showAllMonths, selectedMonth]
  );

  const handleDeleteTransaction = useCallback(
    (id: string) => {
      const next = transactions.filter((tx) => tx.id !== id);
      persistTransactions(next);
    },
    [transactions, persistTransactions]
  );

  const handleSwipeDelete = useCallback(
    (tx: Transaction) => {
      const next = transactions.filter((item) => item.id !== tx.id);
      persistTransactions(next);
      setDeletedTx(tx);
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      undoTimerRef.current = setTimeout(() => {
        setDeletedTx(null);
      }, 4500);
    },
    [transactions, persistTransactions]
  );

  const handleUndoDelete = useCallback(() => {
    if (!deletedTx) return;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    triggerLightHaptic();
    persistTransactions([deletedTx, ...transactions]);
    setDeletedTx(null);
  }, [deletedTx, transactions, persistTransactions]);

  const handleResetAllData = useCallback(() => {
    persistTransactions([]);
  }, [persistTransactions]);

  const handleCreateCategory = useCallback(
    (cat: Category) => {
      const next = [...customCategories, cat];
      setCustomCategories(next);
      saveCustomCategories(next).catch(() => {});
    },
    [customCategories]
  );

  const openNewTransaction = (type: TransactionType) => {
    setEditingTx(null);
    setTxModalInitialType(type);
    setTxModalVisible(true);
  };

  const openEditTransaction = (tx: Transaction) => {
    if (tx.type === 'transfer') {
      setEditingTransfer(tx);
      setTransferVisible(true);
      return;
    }
    setEditingTx(tx);
    setTxModalInitialType(tx.type);
    setTxModalVisible(true);
  };

  const openWalletManager = (createMode = false) => {
    setWalletManagerCreateMode(createMode);
    setWalletManagerVisible(true);
  };

  const openNewTransfer = () => {
    setEditingTransfer(null);
    setTransferVisible(true);
  };

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.outerRoot, isDesktopWeb && styles.desktopBackdrop]}>
      <SafeAreaView
        style={[
          styles.safeContainer,
          isDesktopWeb && [styles.desktopPhoneFrame, SHADOWS.hero],
        ]}
        edges={['top', 'left', 'right']}
      >
        <StatusBar style="dark" />

        {/* Top iOS Navigation Header */}
        <View style={styles.topHeader}>
          <View>
            <Text style={styles.appTitle}>Sổ Thu Chi</Text>
            <Text style={styles.appSubtitle}>
              Ghi chép cá nhân • iOS Offline
            </Text>
          </View>

          <TouchableOpacity
            id="btn-manage-wallets"
            style={styles.headerWalletBtn}
            onPress={() => {
              triggerLightHaptic();
              openWalletManager(false);
            }}
          >
            <Ionicons name="wallet-outline" size={16} color={COLORS.accent} />
            <Text style={styles.headerWalletText}>
              Quản lý ví ({wallets.length})
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Multi-Wallet Horizontal Switcher */}
          <WalletSwitcher
            wallets={wallets}
            selectedWalletId={selectedWalletId}
            walletBalances={walletBalances}
            totalBalance={totalAllBalance}
            onSelectWallet={handleSelectWallet}
            onPressAddWallet={() => openWalletManager(true)}
            onPressManageWallets={() => openWalletManager(false)}
          />

          {/* Wallet Balance & Quick Actions */}
          <BalanceCard
            summary={overallSummary}
            activeWallet={activeWallet}
            walletCount={wallets.length}
            canTransfer={wallets.length >= 2}
            onPressTopUp={() => setTopUpVisible(true)}
            onPressTransfer={openNewTransfer}
            onPressAddIncome={() => openNewTransaction('income')}
            onPressAddExpense={() => openNewTransaction('expense')}
          />

          {/* Period / Month Selector Bar */}
          <View style={[styles.monthBar, SHADOWS.card]}>
            {!showAllMonths ? (
              <View style={styles.monthNavGroup}>
                <TouchableOpacity
                  style={styles.monthArrow}
                  onPress={() => {
                    triggerLightHaptic();
                    setSelectedMonth((m) => shiftMonthKey(m, -1));
                  }}
                  accessibilityLabel="Tháng trước"
                >
                  <Ionicons
                    name="chevron-back"
                    size={18}
                    color={COLORS.textPrimary}
                  />
                </TouchableOpacity>

                <Text style={styles.monthLabel}>
                  {formatMonthLabelVi(selectedMonth)}
                </Text>

                <TouchableOpacity
                  style={styles.monthArrow}
                  onPress={() => {
                    triggerLightHaptic();
                    setSelectedMonth((m) => shiftMonthKey(m, 1));
                  }}
                  accessibilityLabel="Tháng sau"
                >
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={COLORS.textPrimary}
                  />
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={styles.monthLabel}>Tất cả các tháng</Text>
            )}

            <TouchableOpacity
              style={[
                styles.allTimeToggle,
                showAllMonths && styles.allTimeToggleActive,
              ]}
              onPress={() => {
                triggerLightHaptic();
                setShowAllMonths((v) => !v);
              }}
            >
              <Text
                style={[
                  styles.allTimeToggleText,
                  showAllMonths && styles.allTimeToggleTextActive,
                ]}
              >
                {showAllMonths ? 'Xem theo tháng' : 'Tất cả'}
              </Text>
            </TouchableOpacity>
          </View>

          {activeTab === 'ledger' ? (
            <>
              {/* Search & Type Filter */}
              <View style={styles.searchBox}>
                <Ionicons
                  name="search-outline"
                  size={17}
                  color={COLORS.textTertiary}
                />
                <TextInput
                  id="input-search-notes"
                  style={styles.searchInput}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Tìm nội dung thu chi (VD: phở, lương, điện...)"
                  placeholderTextColor={COLORS.textTertiary}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Ionicons
                      name="close-circle"
                      size={17}
                      color={COLORS.textTertiary}
                    />
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.filterPillsRow}>
                {(
                  [
                    { key: 'all', label: 'Tất cả' },
                    { key: 'expense', label: 'Chi' },
                    { key: 'income', label: 'Thu' },
                    { key: 'topup', label: 'Nạp ví' },
                    { key: 'transfer', label: 'Chuyển' },
                  ] as Array<{ key: FilterType; label: string }>
                ).map((pill) => {
                  const active = filterType === pill.key;
                  return (
                    <TouchableOpacity
                      key={pill.key}
                      style={[
                        styles.filterPill,
                        active && styles.filterPillActive,
                      ]}
                      onPress={() => {
                        triggerLightHaptic();
                        setFilterType(pill.key);
                      }}
                    >
                      <Text
                        style={[
                          styles.filterPillText,
                          active && styles.filterPillTextActive,
                        ]}
                        numberOfLines={1}
                      >
                        {pill.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TransactionList
                dayGroups={dayGroups}
                customCategories={customCategories}
                wallets={wallets}
                selectedWalletId={selectedWalletId}
                onEditTransaction={openEditTransaction}
                onDeleteTransaction={handleSwipeDelete}
                onPressEmptyAdd={() => openNewTransaction('expense')}
              />
            </>
          ) : (
            <CategorySummaryView
              transactions={periodTransactions}
              customCategories={customCategories}
            />
          )}
        </ScrollView>

        {/* Bottom iOS Tab Bar with Central Quick-Note Button */}
        <View style={styles.bottomBar}>
          <TouchableOpacity
            id="tab-ledger"
            style={styles.tabItem}
            onPress={() => {
              triggerLightHaptic();
              setActiveTab('ledger');
            }}
          >
            <Ionicons
              name={activeTab === 'ledger' ? 'reader' : 'reader-outline'}
              size={22}
              color={
                activeTab === 'ledger' ? COLORS.primary : COLORS.textTertiary
              }
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === 'ledger' && styles.tabLabelActive,
              ]}
            >
              Sổ ghi chép
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            id="btn-fab-add"
            style={[styles.fabButton, SHADOWS.floating]}
            activeOpacity={0.88}
            onPress={() => {
              triggerLightHaptic();
              openNewTransaction('expense');
            }}
            accessibilityLabel="Thêm khoản thu chi mới"
          >
            <Ionicons name="add" size={28} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            id="tab-categories"
            style={styles.tabItem}
            onPress={() => {
              triggerLightHaptic();
              setActiveTab('categories');
            }}
          >
            <Ionicons
              name={
                activeTab === 'categories' ? 'pie-chart' : 'pie-chart-outline'
              }
              size={22}
              color={
                activeTab === 'categories'
                  ? COLORS.primary
                  : COLORS.textTertiary
              }
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === 'categories' && styles.tabLabelActive,
              ]}
            >
              Danh mục
            </Text>
          </TouchableOpacity>
        </View>

        {/* Floating Undo Toast after Swipe-Delete */}
        {deletedTx && (
          <View style={[styles.undoToast, SHADOWS.floating]}>
            <Text style={styles.undoToastText} numberOfLines={1}>
              Đã xóa "{deletedTx.note}"
            </Text>
            <TouchableOpacity
              onPress={handleUndoDelete}
              style={styles.undoActionBtn}
            >
              <Text style={styles.undoActionText}>Hoàn tác</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Modals */}
        <WalletManagerModal
          visible={walletManagerVisible}
          startInCreateMode={walletManagerCreateMode}
          wallets={wallets}
          transactions={transactions}
          walletBalances={walletBalances}
          selectedWalletId={selectedWalletId}
          onClose={() => setWalletManagerVisible(false)}
          onSelectWallet={handleSelectWallet}
          onCreateWallet={handleCreateWallet}
          onUpdateWallet={handleUpdateWallet}
          onDeleteWallet={handleDeleteWallet}
        />

        <TransferModal
          visible={transferVisible}
          wallets={wallets}
          walletBalances={walletBalances}
          defaultFromWalletId={defaultActionWalletId}
          editingTransfer={editingTransfer}
          onClose={() => {
            setTransferVisible(false);
            setEditingTransfer(null);
          }}
          onConfirmTransfer={handleConfirmTransfer}
          onDeleteTransfer={handleDeleteTransaction}
        />

        <TopUpModal
          visible={topUpVisible}
          wallets={wallets}
          walletBalances={walletBalances}
          defaultWalletId={defaultActionWalletId}
          onClose={() => setTopUpVisible(false)}
          onConfirmTopUp={handleConfirmTopUp}
          onResetAllData={handleResetAllData}
        />

        <TransactionModal
          visible={txModalVisible}
          initialType={txModalInitialType}
          editingTransaction={editingTx}
          customCategories={customCategories}
          wallets={wallets}
          defaultWalletId={defaultActionWalletId}
          onClose={() => setTxModalVisible(false)}
          onSave={handleSaveTransaction}
          onDelete={handleDeleteTransaction}
          onCreateCategory={handleCreateCategory}
        />
      </SafeAreaView>
    </View>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <MainScreen />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  outerRoot: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  desktopBackdrop: {
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  safeContainer: {
    flex: 1,
    width: '100%',
    backgroundColor: COLORS.background,
  },
  desktopPhoneFrame: {
    maxWidth: 430,
    maxHeight: 900,
    borderRadius: 36,
    overflow: 'hidden',
    borderWidth: 6,
    borderColor: '#0F172A',
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 10,
  },
  appTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
  },
  appSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  headerWalletBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.topupBg,
    borderWidth: 1,
    borderColor: COLORS.topupBorder,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  headerWalletText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.accent,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 110,
  },
  monthBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  monthNavGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  monthArrow: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    paddingHorizontal: 4,
  },
  allTimeToggle: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceSubtle,
  },
  allTimeToggleActive: {
    backgroundColor: COLORS.primary,
  },
  allTimeToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  allTimeToggleTextActive: {
    color: '#FFFFFF',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
    paddingVertical: 2,
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 14,
  },
  filterPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
    paddingHorizontal: 16,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textTertiary,
  },
  tabLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  fabButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -24,
  },
  undoToast: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: Platform.OS === 'ios' ? 92 : 76,
    backgroundColor: COLORS.heroBg,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  undoToastText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  undoActionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
  },
  undoActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#38BDF8',
  },
});
