import { useFocusEffect, useRouter } from 'expo-router';
import { ChevronDown, ChevronUp, Search } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Input } from '@/components/Input';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Screen, useScreenInsets } from '@/components/Screen';
import { TransactionItem } from '@/components/TransactionItem';
import { AppColors } from '@/constants/colors';
import { AppTheme } from '@/constants/theme';
import { Spacing } from '@/constants/layout';
import { useAppStore } from '@/store/useAppStore';
import { useAccountStore } from '@/store/useAccountStore';
import { useCategoryStore } from '@/store/useCategoryStore';
import { useTransactionStore } from '@/store/useTransactionStore';
import type { Category, TransactionFilters, TransactionType, TransactionWithDetails } from '@/types';
import { formatGroupDate } from '@/utils/dates';

type FilterType = 'all' | TransactionType;

const EMPTY_ADVANCED = {
  dateFrom: '',
  dateTo: '',
  categoryId: null as number | null,
  accountId: null as number | null,
  amountMin: '',
  amountMax: '',
};

export default function TransactionsScreen() {
  const router = useRouter();
  const currency = useAppStore((s) => s.currency);
  const { transactions, loading, loadWithFilters } = useTransactionStore();
  const { accounts, loadAccounts } = useAccountStore();
  const { categories, loadCategories } = useCategoryStore();
  const { bottomPadding } = useScreenInsets();

  const [filter, setFilter] = useState<FilterType>('all');
  const [query, setQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [advanced, setAdvanced] = useState(EMPTY_ADVANCED);
  const [expenseCategories, setExpenseCategories] = useState<Category[]>([]);
  const [incomeCategories, setIncomeCategories] = useState<Category[]>([]);

  useEffect(() => {
    void loadAccounts();
    void loadCategories();
  }, [loadAccounts, loadCategories]);

  useEffect(() => {
    setExpenseCategories(categories.filter((c) => c.type === 'expense'));
    setIncomeCategories(categories.filter((c) => c.type === 'income'));
  }, [categories]);

  const buildFilters = useCallback((): TransactionFilters => {
    const amountMin = advanced.amountMin.trim() ? parseFloat(advanced.amountMin) : null;
    const amountMax = advanced.amountMax.trim() ? parseFloat(advanced.amountMax) : null;

    return {
      query: query.trim() || undefined,
      type: filter,
      dateFrom: advanced.dateFrom.trim() || undefined,
      dateTo: advanced.dateTo.trim() || undefined,
      categoryId: advanced.categoryId,
      accountId: advanced.accountId,
      amountMin: amountMin != null && !isNaN(amountMin) ? amountMin : null,
      amountMax: amountMax != null && !isNaN(amountMax) ? amountMax : null,
    };
  }, [advanced, filter, query]);

  const applyFilters = useCallback(() => {
    void loadWithFilters(buildFilters());
  }, [buildFilters, loadWithFilters]);

  useFocusEffect(
    useCallback(() => {
      applyFilters();
    }, [applyFilters]),
  );

  useEffect(() => {
    applyFilters();
  }, [filter, query, applyFilters]);

  const sections = useMemo(() => {
    const grouped = new Map<string, TransactionWithDetails[]>();
    for (const t of transactions) {
      const list = grouped.get(t.date) ?? [];
      list.push(t);
      grouped.set(t.date, list);
    }
    return Array.from(grouped.entries()).map(([date, items]) => ({ date, items }));
  }, [transactions]);

  const hasActiveAdvanced =
    advanced.dateFrom.trim() !== '' ||
    advanced.dateTo.trim() !== '' ||
    advanced.categoryId != null ||
    advanced.accountId != null ||
    advanced.amountMin.trim() !== '' ||
    advanced.amountMax.trim() !== '';

  const handleSearch = (text: string) => {
    setQuery(text);
  };

  const handleFilter = (next: FilterType) => {
    setFilter(next);
  };

  const handleClearFilters = () => {
    setQuery('');
    setFilter('all');
    setAdvanced(EMPTY_ADVANCED);
    void loadWithFilters({ type: 'all' });
  };

  const allCategories =
    filter === 'income'
      ? incomeCategories
      : filter === 'expense'
        ? expenseCategories
        : categories;

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.header}>
        <ScreenHeader title="Transactions" subtitle="Search and filter your activity" />
        <View style={styles.searchRow}>
          <Search size={18} color={AppColors.textMuted} />
          <Input
            placeholder="Search note, category, account..."
            value={query}
            onChangeText={handleSearch}
            onSubmitEditing={applyFilters}
            style={styles.searchInput}
          />
        </View>

        <View style={styles.filters}>
          {(['all', 'expense', 'income'] as FilterType[]).map((f) => (
            <Pressable
              key={f}
              onPress={() => handleFilter(f)}
              style={[styles.filterBtn, filter === f && styles.filterActive]}>
              <AppText
                variant="caption"
                color={filter === f ? AppColors.gold : AppColors.textSecondary}
                style={styles.filterText}>
                {f === 'all' ? 'All' : f === 'expense' ? 'Expenses' : 'Income'}
              </AppText>
            </Pressable>
          ))}
        </View>

        <Pressable
          onPress={() => setFiltersOpen((v) => !v)}
          style={styles.advancedToggle}>
          <AppText variant="body" style={styles.advancedToggleText}>
            Advanced Filters{hasActiveAdvanced ? ' · Active' : ''}
          </AppText>
          {filtersOpen ? (
            <ChevronUp size={18} color={AppColors.textSecondary} />
          ) : (
            <ChevronDown size={18} color={AppColors.textSecondary} />
          )}
        </Pressable>

        {filtersOpen ? (
          <View style={styles.advancedPanel}>
            <Input
              label="From date (YYYY-MM-DD)"
              placeholder="2026-01-01"
              value={advanced.dateFrom}
              onChangeText={(v) => setAdvanced((s) => ({ ...s, dateFrom: v }))}
            />
            <Input
              label="To date (YYYY-MM-DD)"
              placeholder="2026-12-31"
              value={advanced.dateTo}
              onChangeText={(v) => setAdvanced((s) => ({ ...s, dateTo: v }))}
            />
            <Input
              label="Min amount"
              placeholder="0"
              value={advanced.amountMin}
              onChangeText={(v) => setAdvanced((s) => ({ ...s, amountMin: v }))}
              keyboardType="decimal-pad"
            />
            <Input
              label="Max amount"
              placeholder="1000"
              value={advanced.amountMax}
              onChangeText={(v) => setAdvanced((s) => ({ ...s, amountMax: v }))}
              keyboardType="decimal-pad"
            />

            <AppText variant="caption" style={styles.filterLabel}>
              Category
            </AppText>
            <View style={styles.chipRow}>
              <Pressable
                onPress={() => setAdvanced((s) => ({ ...s, categoryId: null }))}
                style={[styles.chip, advanced.categoryId == null && styles.chipActive]}>
                <AppText variant="caption" style={styles.chipText}>
                  All
                </AppText>
              </Pressable>
              {allCategories.map((cat) => (
                <Pressable
                  key={cat.id}
                  onPress={() => setAdvanced((s) => ({ ...s, categoryId: cat.id }))}
                  style={[styles.chip, advanced.categoryId === cat.id && styles.chipActive]}>
                  <AppText variant="caption" style={styles.chipText}>
                    {cat.name}
                  </AppText>
                </Pressable>
              ))}
            </View>

            <AppText variant="caption" style={styles.filterLabel}>
              Account
            </AppText>
            <View style={styles.chipRow}>
              <Pressable
                onPress={() => setAdvanced((s) => ({ ...s, accountId: null }))}
                style={[styles.chip, advanced.accountId == null && styles.chipActive]}>
                <AppText variant="caption" style={styles.chipText}>
                  All
                </AppText>
              </Pressable>
              {accounts.map((acc) => (
                <Pressable
                  key={acc.id}
                  onPress={() => setAdvanced((s) => ({ ...s, accountId: acc.id }))}
                  style={[styles.chip, advanced.accountId === acc.id && styles.chipActive]}>
                  <AppText variant="caption" style={styles.chipText}>
                    {acc.name}
                  </AppText>
                </Pressable>
              ))}
            </View>

            <View style={styles.advancedActions}>
              <AppButton title="Apply Filters" onPress={applyFilters} style={styles.applyBtn} />
              <AppButton title="Clear Filters" variant="ghost" onPress={handleClearFilters} />
            </View>
          </View>
        ) : null}
      </View>

      <FlatList
        style={styles.list}
        data={sections}
        keyExtractor={(item) => item.date}
        contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding }]}
        ListEmptyComponent={
          !loading ? (
            <EmptyState
              title="No transactions found"
              message="Try adjusting your filters or add a new transaction."
            />
          ) : null
        }
        renderItem={({ item }) => (
          <View style={styles.section}>
            <AppText variant="caption" style={styles.dateLabel}>
              {formatGroupDate(item.date)}
            </AppText>
            <Card>
              {item.items.map((t, i) => (
                <View key={t.id}>
                  <TransactionItem
                    transaction={t}
                    currency={currency}
                    onPress={() => router.push(`/edit-transaction/${t.id}`)}
                  />
                  {i < item.items.length - 1 ? <View style={styles.divider} /> : null}
                </View>
              ))}
            </Card>
          </View>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
    backgroundColor: AppColors.background,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: AppColors.card,
    borderWidth: 1,
    borderColor: AppColors.border,
    borderRadius: AppTheme.radius.lg,
    paddingHorizontal: Spacing.md,
  },
  searchInput: {
    flex: 1,
    borderWidth: 0,
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: AppColors.card,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  filterActive: {
    borderColor: AppColors.gold,
    backgroundColor: AppColors.goldMuted,
  },
  filterText: {
    fontWeight: '600',
  },
  advancedToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  advancedToggleText: {
    fontWeight: '600',
  },
  advancedPanel: {
    gap: 10,
    paddingBottom: 4,
  },
  filterLabel: {
    fontWeight: '600',
    marginTop: 4,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: AppColors.card,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  chipActive: {
    borderColor: AppColors.navy,
    backgroundColor: AppColors.navyMuted,
  },
  chipText: {
    fontWeight: '600',
  },
  advancedActions: {
    gap: 4,
    marginTop: 4,
  },
  applyBtn: {
    marginTop: 4,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
    flexGrow: 1,
  },
  section: {
    gap: Spacing.sm,
  },
  dateLabel: {
    fontWeight: '700',
    marginLeft: 4,
    color: AppColors.navy,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  divider: {
    height: 1,
    backgroundColor: AppColors.border,
  },
});
