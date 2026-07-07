import { useFocusEffect, useRouter } from 'expo-router';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Dimensions, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { BarChart, PieChart } from 'react-native-gifted-charts';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { ChartLegend } from '@/components/ChartLegend';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Screen } from '@/components/Screen';
import { AppColors } from '@/constants/colors';
import { AppTheme } from '@/constants/theme';
import {
  getAverageDailySpend,
  getCategorySpending,
  getHighestTransaction,
  getLast6MonthsExpenses,
  getMonthlySummary,
} from '@/database/reportService';
import { getSmartInsights } from '@/database/insightService';
import { APP_NAME, APP_TAGLINE } from '@/constants/branding';
import { useAppStore } from '@/store/useAppStore';
import type { CategorySpending, MonthExpense, SmartInsight } from '@/types';
import { formatCurrency } from '@/utils/currency';
import { formatMonthYear, getCurrentMonthKey, shiftMonth } from '@/utils/dates';
import { getTopCategory } from '@/utils/calculations';

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function ReportsScreen() {
  const router = useRouter();
  const currency = useAppStore((s) => s.currency);
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey());
  const [summary, setSummary] = useState({ income: 0, expenses: 0, net: 0 });
  const [spending, setSpending] = useState<CategorySpending[]>([]);
  const [last6, setLast6] = useState<MonthExpense[]>([]);
  const [avgDaily, setAvgDaily] = useState(0);
  const [highest, setHighest] = useState<{ amount: number; name: string } | null>(null);
  const [insights, setInsights] = useState<SmartInsight[]>([]);

  const loadData = useCallback(async () => {
    const [monthlySummary, categorySpending, sixMonths, daily, topTx, smartInsights] =
      await Promise.all([
      getMonthlySummary(monthKey),
      getCategorySpending(monthKey),
      getLast6MonthsExpenses(),
      getAverageDailySpend(monthKey),
      getHighestTransaction(monthKey),
      getSmartInsights(monthKey, currency),
    ]);
    setSummary(monthlySummary);
    setSpending(categorySpending);
    setLast6(sixMonths);
    setAvgDaily(daily);
    setHighest(
      topTx ? { amount: topTx.amount, name: topTx.category_name } : null,
    );
    setInsights(smartInsights);
  }, [monthKey, currency]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const topCategory = getTopCategory(spending);
  const maxBar = Math.max(...last6.map((m) => m.amount), 1);
  const chartWidth = Math.max(last6.length * 52, SCREEN_WIDTH - 80);

  const pieData = spending.map((s) => ({
    value: s.amount,
    color: s.category_color ?? AppColors.primary,
    text: s.category_name,
  }));

  const barData = last6.map((m) => ({
    value: m.amount,
    label: m.label,
    frontColor: AppColors.gold,
  }));

  return (
    <Screen>
      <ScreenHeader title="Reports" subtitle={`${APP_NAME} · ${APP_TAGLINE}`} />

      <Card style={styles.monthNavCard}>
        <Pressable onPress={() => setMonthKey(shiftMonth(monthKey, -1))} style={styles.navBtn}>
          <ChevronLeft size={22} color={AppColors.navy} />
        </Pressable>
        <AppText variant="heading" style={styles.monthLabel} numberOfLines={1}>
          {formatMonthYear(monthKey)}
        </AppText>
        <Pressable onPress={() => setMonthKey(shiftMonth(monthKey, 1))} style={styles.navBtn}>
          <ChevronRight size={22} color={AppColors.navy} />
        </Pressable>
      </Card>

      {insights.length > 0 ? (
        <Card>
          <AppText variant="heading">Smart Insights</AppText>
          <View style={styles.insightsList}>
            {insights.map((insight) => (
              <View key={insight.id} style={styles.insightRow}>
                <AppText variant="body" style={styles.insightTitle}>
                  {insight.title}
                </AppText>
                <AppText
                  variant="caption"
                  color={
                    insight.tone === 'positive'
                      ? AppColors.income
                      : insight.tone === 'negative'
                        ? AppColors.expense
                        : AppColors.textSecondary
                  }>
                  {insight.description}
                </AppText>
              </View>
            ))}
          </View>
        </Card>
      ) : null}

      <View style={styles.summaryRow}>
        <Card style={styles.summaryCard}>
          <AppText variant="caption">Income</AppText>
          <AppText variant="caption" color={AppColors.income} style={styles.summaryAmount} numberOfLines={1} adjustsFontSizeToFit>
            {formatCurrency(summary.income, currency)}
          </AppText>
        </Card>
        <Card style={styles.summaryCard}>
          <AppText variant="caption">Expenses</AppText>
          <AppText variant="caption" color={AppColors.expense} style={styles.summaryAmount} numberOfLines={1} adjustsFontSizeToFit>
            {formatCurrency(summary.expenses, currency)}
          </AppText>
        </Card>
        <Card style={styles.summaryCard}>
          <AppText variant="caption">Net</AppText>
          <AppText
            variant="caption"
            color={summary.net >= 0 ? AppColors.income : AppColors.expense}
            style={styles.summaryAmount}
            numberOfLines={1}
            adjustsFontSizeToFit>
            {formatCurrency(summary.net, currency, { showSign: true })}
          </AppText>
        </Card>
      </View>

      <View style={styles.metricsRow}>
        <Card style={styles.metricCard}>
          <AppText variant="caption">Top Category</AppText>
          <AppText variant="body" style={styles.metricValue} numberOfLines={1}>
            {topCategory?.category_name ?? '—'}
          </AppText>
          {topCategory ? (
            <AppText variant="caption" numberOfLines={1}>
              {formatCurrency(topCategory.amount, currency)}
            </AppText>
          ) : null}
        </Card>
        <Card style={styles.metricCard}>
          <AppText variant="caption">Avg Daily Spend</AppText>
          <AppText variant="body" style={styles.metricValue} numberOfLines={1} adjustsFontSizeToFit>
            {formatCurrency(avgDaily, currency)}
          </AppText>
        </Card>
      </View>

      {highest ? (
        <Card>
          <AppText variant="caption">Highest Transaction</AppText>
          <AppText variant="heading" style={styles.metricValue} numberOfLines={1} adjustsFontSizeToFit>
            {formatCurrency(highest.amount, currency)}
          </AppText>
          <AppText variant="caption" numberOfLines={1}>
            {highest.name}
          </AppText>
        </Card>
      ) : null}

      <Card>
        <AppText variant="heading">Last 6 Months Expenses</AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.barScroll}>
          <BarChart
            data={barData}
            width={chartWidth}
            barWidth={28}
            spacing={16}
            roundedTop
            noOfSections={4}
            maxValue={maxBar * 1.1}
            yAxisTextStyle={{ color: AppColors.textMuted, fontSize: 10 }}
            xAxisLabelTextStyle={{ color: AppColors.textMuted, fontSize: 10 }}
            height={180}
          />
        </ScrollView>
      </Card>

      {pieData.length > 0 ? (
        <Card>
          <AppText variant="heading">Category Breakdown</AppText>
          <View style={styles.pieWrap}>
            <PieChart data={pieData} donut radius={80} innerRadius={50} showText={false} />
          </View>
          <ChartLegend
            items={spending.map((s) => ({
              label: s.category_name,
              color: s.category_color ?? AppColors.primary,
              value: formatCurrency(s.amount, currency),
            }))}
          />
        </Card>
      ) : null}

      <Pressable onPress={() => router.push('/calendar')}>
        <Card style={styles.calendarLink}>
          <Calendar size={20} color={AppColors.gold} />
          <View style={styles.calendarLinkText}>
            <AppText variant="body" style={styles.calendarTitle}>
              Spending Calendar
            </AppText>
            <AppText variant="caption">View daily spending on a calendar</AppText>
          </View>
          <ChevronRight size={20} color={AppColors.textMuted} />
        </Card>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  monthNavCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  navBtn: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: AppColors.card,
    flexShrink: 0,
  },
  monthLabel: {
    flex: 1,
    textAlign: 'center',
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  summaryCard: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  summaryAmount: {
    fontSize: 15,
    fontWeight: '700',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricCard: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  metricValue: {
    fontWeight: '600',
  },
  barScroll: {
    marginTop: 12,
    overflow: 'visible',
  },
  pieWrap: {
    alignItems: 'center',
    paddingVertical: 12,
    overflow: 'hidden',
  },
  insightsList: {
    marginTop: 12,
    gap: 12,
  },
  insightRow: {
    gap: 4,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.border,
  },
  insightTitle: {
    fontWeight: '600',
  },
  calendarLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  calendarLinkText: {
    flex: 1,
    gap: 2,
  },
  calendarTitle: {
    fontWeight: '600',
  },
});
