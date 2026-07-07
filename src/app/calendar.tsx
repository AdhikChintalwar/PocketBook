import { useFocusEffect, useRouter } from 'expo-router';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  isToday,
  startOfMonth,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { TransactionItem } from '@/components/TransactionItem';
import { AppColors } from '@/constants/colors';
import { getDailyExpenseTotals, getTransactionsForDate } from '@/database/calendarService';
import { useAppStore } from '@/store/useAppStore';
import type { TransactionWithDetails } from '@/types';
import { formatCurrency } from '@/utils/currency';
import {
  formatDisplayDate,
  formatMonthYear,
  getCurrentMonthKey,
  toDateString,
  toMonthKey,
} from '@/utils/dates';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarScreen() {
  const router = useRouter();
  const currency = useAppStore((s) => s.currency);
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey());
  const [expenseMap, setExpenseMap] = useState<Map<string, number>>(new Map());
  const [selectedDate, setSelectedDate] = useState<string | null>(toDateString(new Date()));
  const [dayTransactions, setDayTransactions] = useState<TransactionWithDetails[]>([]);

  const monthDate = useMemo(() => {
    const [year, month] = monthKey.split('-').map(Number);
    return new Date(year, month - 1, 1);
  }, [monthKey]);

  const calendarDays = useMemo(() => {
    const start = startOfMonth(monthDate);
    const end = endOfMonth(monthDate);
    const days = eachDayOfInterval({ start, end });
    const leadingBlanks = getDay(start);
    return { days, leadingBlanks };
  }, [monthDate]);

  const loadMonth = useCallback(async () => {
    const totals = await getDailyExpenseTotals(monthKey);
    const map = new Map(totals.map((row) => [row.date, row.total]));
    setExpenseMap(map);
  }, [monthKey]);

  const loadDay = useCallback(async (date: string) => {
    const txs = await getTransactionsForDate(date);
    setDayTransactions(txs);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadMonth();
      if (selectedDate) {
        void loadDay(selectedDate);
      }
    }, [loadMonth, loadDay, selectedDate]),
  );

  const handleSelectDay = (date: Date) => {
    const dateStr = toDateString(date);
    setSelectedDate(dateStr);
    void loadDay(dateStr);
  };

  const shiftMonthNav = (delta: number) => {
    const next = delta >= 0 ? addMonths(monthDate, delta) : subMonths(monthDate, Math.abs(delta));
    setMonthKey(toMonthKey(next));
    setSelectedDate(null);
    setDayTransactions([]);
  };

  const monthTotal = useMemo(() => {
    let total = 0;
    expenseMap.forEach((v) => {
      total += v;
    });
    return total;
  }, [expenseMap]);

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable onPress={() => shiftMonthNav(-1)} hitSlop={12}>
          <ChevronLeft size={24} color={AppColors.text} />
        </Pressable>
        <View style={styles.headerCenter}>
          <AppText variant="heading">{formatMonthYear(monthKey)}</AppText>
          <AppText variant="caption">{formatCurrency(monthTotal, currency)} spent</AppText>
        </View>
        <Pressable onPress={() => shiftMonthNav(1)} hitSlop={12}>
          <ChevronRight size={24} color={AppColors.text} />
        </Pressable>
      </View>

      <Card>
        <View style={styles.weekdayRow}>
          {WEEKDAYS.map((day) => (
            <AppText key={day} variant="caption" style={styles.weekdayLabel}>
              {day}
            </AppText>
          ))}
        </View>

        <View style={styles.grid}>
          {Array.from({ length: calendarDays.leadingBlanks }).map((_, i) => (
            <View key={`blank-${i}`} style={styles.dayCell} />
          ))}

          {calendarDays.days.map((day) => {
            const dateStr = toDateString(day);
            const spent = expenseMap.get(dateStr) ?? 0;
            const selected = selectedDate === dateStr;
            const hasSpending = spent > 0;
            const today = isToday(day);

            return (
              <Pressable
                key={dateStr}
                onPress={() => handleSelectDay(day)}
                style={[
                  styles.dayCell,
                  hasSpending && styles.dayCellSpending,
                  selected && styles.dayCellSelected,
                  today && styles.dayCellToday,
                ]}>
                <AppText
                  variant="caption"
                  style={[styles.dayNumber, selected && styles.dayNumberSelected]}
                  color={selected ? '#fff' : AppColors.text}>
                  {format(day, 'd')}
                </AppText>
                {hasSpending ? (
                  <AppText
                    variant="caption"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.6}
                    style={[styles.dayAmount, selected && styles.dayAmountSelected]}
                    color={selected ? '#fff' : AppColors.expense}>
                    {formatCurrency(spent, currency)}
                  </AppText>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </Card>

      {selectedDate ? (
        <View style={styles.daySection}>
          <AppText variant="heading">{formatDisplayDate(selectedDate)}</AppText>
          {dayTransactions.length === 0 ? (
            <Card>
              <EmptyState title="No transactions" message="Nothing recorded for this day." />
            </Card>
          ) : (
            <Card>
              {dayTransactions.map((t, i) => (
                <View key={t.id}>
                  <TransactionItem
                    transaction={t}
                    currency={currency}
                    onPress={() => router.push(`/edit-transaction/${t.id}`)}
                  />
                  {i < dayTransactions.length - 1 ? <View style={styles.divider} /> : null}
                </View>
              ))}
            </Card>
          )}
        </View>
      ) : (
        <AppText variant="caption" style={styles.hint}>
          Tap a day to see transactions
        </AppText>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  headerCenter: {
    alignItems: 'center',
    gap: 2,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekdayLabel: {
    flex: 1,
    textAlign: 'center',
    fontWeight: '600',
    color: AppColors.textMuted,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
    borderRadius: 10,
    gap: 1,
  },
  dayCellSpending: {
    backgroundColor: AppColors.expenseLight,
  },
  dayCellSelected: {
    backgroundColor: AppColors.primary,
  },
  dayCellToday: {
    borderWidth: 1,
    borderColor: AppColors.primary,
  },
  dayNumber: {
    fontWeight: '600',
  },
  dayNumberSelected: {
    color: '#fff',
  },
  dayAmount: {
    fontSize: 9,
    fontWeight: '600',
    maxWidth: '100%',
  },
  dayAmountSelected: {
    color: '#fff',
  },
  daySection: {
    gap: 12,
    marginTop: 8,
  },
  divider: {
    height: 1,
    backgroundColor: AppColors.border,
  },
  hint: {
    textAlign: 'center',
    marginTop: 16,
  },
});
