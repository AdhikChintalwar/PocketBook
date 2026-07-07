import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { AppColors } from '@/constants/colors';
import { AppTheme, Shadows } from '@/constants/theme';

interface SummaryCardProps {
  monthLabel?: string;
  value: string;
  income?: string;
  expenses?: string;
  dailyAllowance?: string;
  dailyAllowanceOver?: boolean;
  accent?: 'default' | 'income' | 'expense';
}

export function SummaryCard({
  monthLabel,
  value,
  income,
  expenses,
  dailyAllowance,
  dailyAllowanceOver = false,
  accent = 'default',
}: SummaryCardProps) {
  const valueColor =
    accent === 'income'
      ? AppColors.softGold
      : accent === 'expense'
        ? '#FCA5A5'
        : AppColors.cream;

  return (
    <LinearGradient
      colors={[AppColors.gradientStart, AppColors.gradientEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.gradient, Shadows.card]}>
      <View style={styles.goldAccent} />

      <View style={styles.content}>
        <View style={styles.topRow}>
          <AppText style={styles.label}>Net Balance</AppText>
          {monthLabel ? <AppText style={styles.month}>{monthLabel}</AppText> : null}
        </View>

        <View style={styles.valueWrap}>
          <AppText
            style={[styles.value, { color: valueColor }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.55}>
            {value}
          </AppText>
        </View>

        {income !== undefined && expenses !== undefined ? (
          <View style={styles.footer}>
            <View style={styles.footerItem}>
              <AppText style={styles.footerLabel}>Income</AppText>
              <AppText style={[styles.footerValue, styles.incomeValue]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {income}
              </AppText>
            </View>
            <View style={styles.footerDivider} />
            <View style={styles.footerItem}>
              <AppText style={styles.footerLabel}>Expenses</AppText>
              <AppText style={[styles.footerValue, styles.expenseValue]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {expenses}
              </AppText>
            </View>
          </View>
        ) : null}

        {dailyAllowance ? (
          <View style={styles.allowanceBox}>
            <View style={styles.allowanceDot} />
            <AppText
              style={[styles.allowanceText, dailyAllowanceOver && styles.allowanceOver]}
              numberOfLines={2}>
              {dailyAllowance}
            </AppText>
          </View>
        ) : null}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    borderRadius: AppTheme.radius.xl,
    padding: AppTheme.spacing.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(212, 160, 23, 0.25)',
  },
  goldAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: AppColors.gold,
    opacity: 0.9,
  },
  content: {
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    color: 'rgba(255,248,234,0.85)',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  month: {
    color: AppColors.softGold,
    fontSize: 12,
    fontWeight: '600',
  },
  valueWrap: {
    width: '100%',
    minHeight: 44,
    justifyContent: 'center',
  },
  value: {
    fontSize: 38,
    fontWeight: '700',
    letterSpacing: -0.8,
    lineHeight: 44,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,248,234,0.15)',
    gap: 12,
  },
  footerItem: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  footerDivider: {
    width: 1,
    height: 36,
    backgroundColor: 'rgba(255,248,234,0.15)',
    flexShrink: 0,
  },
  footerLabel: {
    color: 'rgba(255,248,234,0.65)',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  footerValue: {
    color: AppColors.cream,
    fontSize: 16,
    fontWeight: '600',
  },
  incomeValue: {
    color: AppColors.softGold,
  },
  expenseValue: {
    color: '#FCA5A5',
  },
  allowanceBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(255,248,234,0.08)',
    borderRadius: AppTheme.radius.md,
    padding: 12,
    marginTop: 2,
  },
  allowanceDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: AppColors.gold,
    marginTop: 6,
  },
  allowanceText: {
    flex: 1,
    color: 'rgba(255,248,234,0.9)',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  allowanceOver: {
    color: '#FCA5A5',
  },
});
