import { useFocusEffect, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  ArrowDownLeft,
  ArrowUpRight,
  PiggyBank,
  Receipt,
  RefreshCw,
  Zap,
} from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { ChartLegend } from '@/components/ChartLegend';
import { EmptyState } from '@/components/EmptyState';
import { PocketBookLogo } from '@/components/PocketBookLogo';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { SummaryCard } from '@/components/SummaryCard';
import { TransactionItem } from '@/components/TransactionItem';
import { APP_TAGLINE } from '@/constants/branding';
import { AppColors } from '@/constants/colors';
import { AppTheme } from '@/constants/theme';
import { getTotalBudgetForMonth, getMonthExpenseTotal } from '@/database/budgetService';
import { addRecurringNow, getUpcomingRecurring } from '@/database/recurringService';
import { getMonthlySummary, getCategorySpending } from '@/database/reportService';
import { getAllSavingsGoals, getSavingsSummary } from '@/database/savingsGoalService';
import { useAppStore } from '@/store/useAppStore';
import { useTransactionStore } from '@/store/useTransactionStore';
import type { DailyAllowanceResult } from '@/utils/dailyAllowance';
import { getDailyAllowance } from '@/utils/dailyAllowance';
import type { RecurringWithDetails, SavingsGoal } from '@/types';
import { formatCurrency } from '@/utils/currency';
import { formatDisplayDate, formatMonthYear, getCurrentMonthKey } from '@/utils/dates';
import { remainingBudget } from '@/utils/calculations';

const QUICK_ACTIONS = [
  {
    key: 'expense',
    label: 'Expense',
    icon: ArrowUpRight,
    color: AppColors.expense,
    bg: AppColors.expenseLight,
    route: { pathname: '/add-transaction' as const, params: { type: 'expense' } },
  },
  {
    key: 'income',
    label: 'Income',
    icon: ArrowDownLeft,
    color: AppColors.income,
    bg: AppColors.incomeLight,
    route: { pathname: '/add-transaction' as const, params: { type: 'income' } },
  },
  {
    key: 'quick',
    label: 'Quick Add',
    icon: Zap,
    color: AppColors.gold,
    bg: AppColors.cream,
    route: { pathname: '/quick-add' as const, params: { type: 'expense' } },
  },
] as const;

export default function HomeScreen() {
  const router = useRouter();
  const currency = useAppStore((s) => s.currency);
  const { recentTransactions, loadRecentTransactions } = useTransactionStore();
  const [summary, setSummary] = useState({ income: 0, expenses: 0, net: 0 });
  const [totalBudget, setTotalBudget] = useState(0);
  const [monthSpent, setMonthSpent] = useState(0);
  const [categoryData, setCategoryData] = useState<{ value: number; color: string; text: string }[]>([]);
  const [upcomingRecurring, setUpcomingRecurring] = useState<RecurringWithDetails[]>([]);
  const [savingsSummary, setSavingsSummary] = useState({ totalSaved: 0, totalTarget: 0, goalCount: 0 });
  const [topGoal, setTopGoal] = useState<SavingsGoal | null>(null);
  const [dailyAllowance, setDailyAllowance] = useState<DailyAllowanceResult | null>(null);

  const monthKey = getCurrentMonthKey();

  const loadData = useCallback(async () => {
    const [monthlySummary, spending, budget, spent, upcoming, savings, goals, allowance] =
      await Promise.all([
        getMonthlySummary(monthKey),
        getCategorySpending(monthKey),
        getTotalBudgetForMonth(monthKey),
        getMonthExpenseTotal(monthKey),
        getUpcomingRecurring(7),
        getSavingsSummary(),
        getAllSavingsGoals(),
        getDailyAllowance(monthKey),
      ]);
    setSummary(monthlySummary);
    setTotalBudget(budget);
    setMonthSpent(spent);
    setCategoryData(
      spending.slice(0, 6).map((s) => ({
        value: s.amount,
        color: s.category_color ?? AppColors.navy,
        text: s.category_name,
      })),
    );
    setUpcomingRecurring(upcoming);
    setSavingsSummary(savings);
    setTopGoal(goals[0] ?? null);
    setDailyAllowance(allowance);
    await loadRecentTransactions(5);
  }, [loadRecentTransactions, monthKey]);

  const handleAddRecurringNow = (item: RecurringWithDetails) => {
    Alert.alert(
      'Add Now',
      `Create ${item.type} of ${formatCurrency(item.amount, currency)} for ${item.category_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Add',
          onPress: async () => {
            try {
              await addRecurringNow(item.id);
              await loadData();
            } catch {
              Alert.alert('Error', 'Failed to add transaction.');
            }
          },
        },
      ],
    );
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const budgetRemaining = totalBudget > 0 ? remainingBudget(totalBudget, monthSpent) : null;

  const allowanceText = dailyAllowance
    ? dailyAllowance.isOverBudget
      ? `Over budget by ${formatCurrency(dailyAllowance.overBy, currency)}`
      : `${formatCurrency(dailyAllowance.dailyAmount, currency)}/day left · ${dailyAllowance.daysRemaining} days remaining`
    : undefined;

  return (
    <Screen>
      <View style={styles.header}>
        <PocketBookLogo variant="horizontal" size={40} showText />
        <AppText variant="caption" style={styles.tagline}>
          {APP_TAGLINE}
        </AppText>
      </View>

      <SummaryCard
        monthLabel={formatMonthYear(monthKey)}
        value={formatCurrency(summary.net, currency, { showSign: true })}
        income={formatCurrency(summary.income, currency)}
        expenses={formatCurrency(summary.expenses, currency)}
        dailyAllowance={allowanceText}
        dailyAllowanceOver={dailyAllowance?.isOverBudget}
        accent={summary.net >= 0 ? 'default' : 'expense'}
      />

      {budgetRemaining !== null ? (
        <Card style={styles.budgetChip}>
          <AppText variant="label">Remaining Budget</AppText>
          <AppText
            variant="heading"
            color={budgetRemaining >= 0 ? AppColors.income : AppColors.expense}>
            {formatCurrency(budgetRemaining, currency)}
          </AppText>
        </Card>
      ) : null}

      <View style={styles.quickActions}>
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <Pressable
              key={action.key}
              onPress={() => {
                Haptics.selectionAsync();
                router.push(action.route);
              }}
              style={({ pressed }) => [styles.quickAction, pressed && styles.quickActionPressed]}>
              <View style={[styles.quickIcon, { backgroundColor: action.bg }]}>
                <Icon size={20} color={action.color} />
              </View>
              <AppText variant="captionMedium">{action.label}</AppText>
            </Pressable>
          );
        })}
      </View>

      {upcomingRecurring.length > 0 ? (
        <Card>
          <View style={styles.cardHeader}>
            <View style={[styles.cardIcon, { backgroundColor: AppColors.goldMuted }]}>
              <RefreshCw size={16} color={AppColors.gold} />
            </View>
            <AppText variant="heading">Upcoming Recurring</AppText>
          </View>
          {upcomingRecurring.map((item, i) => (
            <View key={item.id}>
              <View style={styles.recurringRow}>
                <View style={styles.recurringInfo}>
                  <AppText variant="bodyMedium" numberOfLines={1}>
                    {item.category_name}
                  </AppText>
                  <AppText variant="caption">
                    Due {formatDisplayDate(item.next_due_date)} · {item.account_name}
                  </AppText>
                </View>
                <View style={styles.recurringActions}>
                  <AppText variant="amountSmall" color={AppColors.expense}>
                    {formatCurrency(item.amount, currency)}
                  </AppText>
                  <Pressable onPress={() => handleAddRecurringNow(item)} style={styles.addNowBtn}>
                    <AppText variant="captionMedium" color={AppColors.navy}>
                      Add Now
                    </AppText>
                  </Pressable>
                </View>
              </View>
              {i < upcomingRecurring.length - 1 ? <View style={styles.divider} /> : null}
            </View>
          ))}
        </Card>
      ) : null}

      {savingsSummary.goalCount > 0 ? (
        <Card>
          <Pressable onPress={() => router.push('/savings-goals')}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardIcon, { backgroundColor: AppColors.incomeLight }]}>
                <PiggyBank size={16} color={AppColors.income} />
              </View>
              <AppText variant="heading">Savings Goals</AppText>
            </View>
            <AppText variant="caption">
              {formatCurrency(savingsSummary.totalSaved, currency)} saved of{' '}
              {formatCurrency(savingsSummary.totalTarget, currency)}
            </AppText>
            {topGoal ? (
              <>
                <AppText variant="bodyMedium" style={styles.goalName}>
                  {topGoal.name}
                </AppText>
                <ProgressBar
                  progress={
                    topGoal.target_amount > 0 ? topGoal.current_amount / topGoal.target_amount : 0
                  }
                  color={AppColors.gold}
                />
                <AppText variant="caption">
                  {Math.round(
                    topGoal.target_amount > 0
                      ? (topGoal.current_amount / topGoal.target_amount) * 100
                      : 0,
                  )}
                  % complete
                </AppText>
              </>
            ) : null}
          </Pressable>
        </Card>
      ) : null}

      {categoryData.length > 0 ? (
        <Card>
          <AppText variant="heading">Spending by Category</AppText>
          <View style={styles.chartWrap}>
            <PieChart data={categoryData} donut radius={78} innerRadius={50} showText={false} />
          </View>
          <ChartLegend
            items={categoryData.map((item) => ({
              label: item.text,
              color: item.color,
            }))}
          />
        </Card>
      ) : null}

      <View style={styles.sectionHeader}>
        <AppText variant="heading">Recent Transactions</AppText>
        {recentTransactions.length > 0 ? (
          <Pressable onPress={() => router.push('/(tabs)/transactions')}>
            <AppText variant="captionMedium" color={AppColors.gold}>
              See all
            </AppText>
          </Pressable>
        ) : null}
      </View>

      {recentTransactions.length === 0 ? (
        <Card>
          <EmptyState
            title="No transactions yet"
            message="Add your first expense or income to start tracking in your money notebook."
            icon={<Receipt size={28} color={AppColors.gold} />}
          />
        </Card>
      ) : (
        <Card padded={false} style={styles.listCard}>
          {recentTransactions.map((t, i) => (
            <View key={t.id} style={styles.listItemWrap}>
              <TransactionItem
                transaction={t}
                currency={currency}
                onPress={() => router.push(`/edit-transaction/${t.id}`)}
              />
              {i < recentTransactions.length - 1 ? <View style={styles.divider} /> : null}
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 4,
    marginBottom: 4,
  },
  tagline: {
    opacity: 0.8,
    marginTop: -2,
  },
  budgetChip: {
    gap: 6,
    backgroundColor: AppColors.cream,
    borderColor: AppColors.goldMuted,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 10,
  },
  quickAction: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    backgroundColor: AppColors.card,
    borderRadius: AppTheme.radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  quickActionPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  quickIcon: {
    width: 40,
    height: 40,
    borderRadius: AppTheme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartWrap: {
    alignItems: 'center',
    paddingVertical: 12,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listCard: {
    paddingHorizontal: AppTheme.spacing.lg,
  },
  listItemWrap: {},
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: AppColors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  cardIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recurringRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
  },
  recurringInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  recurringActions: {
    alignItems: 'flex-end',
    gap: 6,
  },
  addNowBtn: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    backgroundColor: AppColors.cream,
    borderRadius: AppTheme.radius.sm,
    borderWidth: 1,
    borderColor: AppColors.goldMuted,
  },
  goalName: {
    marginTop: 8,
    marginBottom: 8,
  },
});
