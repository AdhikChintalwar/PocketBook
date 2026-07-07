import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Input } from '@/components/Input';
import { ProgressBar } from '@/components/ProgressBar';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Screen } from '@/components/Screen';
import { AppColors } from '@/constants/colors';
import { AppTheme } from '@/constants/theme';
import { useAppStore } from '@/store/useAppStore';
import { useBudgetStore } from '@/store/useBudgetStore';
import { useCategoryStore } from '@/store/useCategoryStore';
import { formatCurrency } from '@/utils/currency';
import { getCurrentMonthKey, formatMonthYear } from '@/utils/dates';
import { budgetProgress, budgetStatus } from '@/utils/calculations';

export default function BudgetsScreen() {
  const currency = useAppStore((s) => s.currency);
  const monthKey = getCurrentMonthKey();
  const { budgets, totalBudget, loadBudgets, setTotal, setCategory } = useBudgetStore();
  const { categories, loadCategories } = useCategoryStore();
  const [totalInput, setTotalInput] = useState('');

  const loadData = useCallback(async () => {
    await Promise.all([loadBudgets(monthKey), loadCategories()]);
  }, [loadBudgets, loadCategories, monthKey]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const totalBudgetRow = budgets.find((b) => b.category_id === null);
  const totalSpent = totalBudgetRow?.spent ?? 0;
  const totalBudgetAmount = totalBudgetRow?.amount ?? totalBudget;

  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const categoryBudgets = budgets.filter((b) => b.category_id !== null);

  const handleSetTotal = async () => {
    const amount = parseFloat(totalInput);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Invalid amount', 'Please enter a valid budget amount.');
      return;
    }
    try {
      await setTotal(monthKey, amount);
      setTotalInput('');
    } catch {
      Alert.alert('Error', 'Failed to save budget.');
    }
  };

  const handleSetCategoryBudget = async (categoryId: number, value: string) => {
    const amount = parseFloat(value);
    if (isNaN(amount) || amount <= 0) return;
    try {
      await setCategory(monthKey, categoryId, amount);
    } catch {
      Alert.alert('Error', 'Failed to save category budget.');
    }
  };

  const getStatusColor = (spent: number, budget: number) => {
    const status = budgetStatus(spent, budget);
    if (status === 'over') return AppColors.expense;
    if (status === 'warning') return AppColors.warning;
    return AppColors.gold;
  };

  return (
    <Screen>
      <ScreenHeader title="Budgets" subtitle={formatMonthYear(monthKey)} />

      <Card style={[styles.section, styles.totalCard]}>
        <AppText variant="heading">Monthly Total Budget</AppText>
        <View style={styles.inputRow}>
          <Input
            placeholder="Enter monthly budget"
            keyboardType="decimal-pad"
            value={totalInput}
            onChangeText={setTotalInput}
            style={styles.flexInput}
          />
          <AppText
            variant="caption"
            color={AppColors.primary}
            style={styles.saveLink}
            onPress={handleSetTotal}>
            Save
          </AppText>
        </View>

        {totalBudgetAmount > 0 ? (
          <View style={styles.progressSection}>
            <View style={styles.progressHeader}>
              <AppText variant="caption">
                {formatCurrency(totalSpent, currency)} of {formatCurrency(totalBudgetAmount, currency)}
              </AppText>
              <AppText
                variant="caption"
                color={getStatusColor(totalSpent, totalBudgetAmount)}>
                {budgetStatus(totalSpent, totalBudgetAmount) === 'over'
                  ? 'Over budget'
                  : budgetStatus(totalSpent, totalBudgetAmount) === 'warning'
                    ? '80%+ used'
                    : 'On track'}
              </AppText>
            </View>
            <ProgressBar
              progress={budgetProgress(totalSpent, totalBudgetAmount)}
              color={getStatusColor(totalSpent, totalBudgetAmount)}
            />
          </View>
        ) : null}
      </Card>

      <AppText variant="heading" style={styles.sectionTitle}>
        Category Budgets
      </AppText>

      {expenseCategories.map((cat) => {
        const existing = categoryBudgets.find((b) => b.category_id === cat.id);
        const spent = existing?.spent ?? 0;
        const budget = existing?.amount ?? 0;

        return (
          <Card key={cat.id} style={styles.categoryCard}>
            <View style={styles.categoryHeader}>
              <AppText variant="body" style={styles.categoryName} numberOfLines={1}>
                {cat.name}
              </AppText>
              {budget > 0 ? (
                <AppText variant="caption" color={getStatusColor(spent, budget)} style={styles.categoryAmount} numberOfLines={1}>
                  {formatCurrency(spent, currency)} / {formatCurrency(budget, currency)}
                </AppText>
              ) : null}
            </View>
            <Input
              placeholder="Set category budget"
              keyboardType="decimal-pad"
              defaultValue={budget > 0 ? String(budget) : ''}
              onEndEditing={(e) => handleSetCategoryBudget(cat.id, e.nativeEvent.text)}
            />
            {budget > 0 ? (
              <ProgressBar
                progress={budgetProgress(spent, budget)}
                color={getStatusColor(spent, budget)}
              />
            ) : null}
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  totalCard: {
    backgroundColor: AppColors.cream,
    borderColor: AppColors.goldMuted,
  },
  section: {
    gap: 12,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  flexInput: {
    flex: 1,
    minWidth: 0,
  },
  saveLink: {
    fontWeight: '600',
    paddingVertical: 12,
    flexShrink: 0,
  },
  progressSection: {
    gap: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionTitle: {
    marginBottom: 0,
  },
  categoryCard: {
    gap: 10,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  categoryName: {
    fontWeight: '600',
    flex: 1,
    minWidth: 0,
  },
  categoryAmount: {
    flexShrink: 0,
    maxWidth: '55%',
    textAlign: 'right',
  },
});
