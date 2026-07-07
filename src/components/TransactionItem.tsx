import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { AppColors } from '@/constants/colors';
import { AppTheme } from '@/constants/theme';
import type { TransactionWithDetails } from '@/types';
import { formatCurrency } from '@/utils/currency';
import { formatDisplayDate } from '@/utils/dates';
import { getCategoryIcon } from '@/utils/icons';

interface TransactionItemProps {
  transaction: TransactionWithDetails;
  currency?: string;
  onPress?: () => void;
  showDate?: boolean;
}

export function TransactionItem({
  transaction,
  currency = 'USD',
  onPress,
  showDate = false,
}: TransactionItemProps) {
  const Icon = getCategoryIcon(transaction.category_icon);
  const isIncome = transaction.type === 'income';
  const amountColor = isIncome ? AppColors.income : AppColors.expense;
  const prefix = isIncome ? '+' : '-';
  const subtitle = [transaction.account_name, transaction.note].filter(Boolean).join(' · ');

  const content = (
    <View style={styles.row}>
      <View
        style={[
          styles.iconWrap,
          {
            backgroundColor: isIncome ? AppColors.incomeLight : AppColors.expenseLight,
            borderColor: isIncome ? 'rgba(22,163,74,0.15)' : 'rgba(220,38,38,0.12)',
          },
        ]}>
        <Icon size={20} color={transaction.category_color ?? (isIncome ? AppColors.income : AppColors.expense)} />
      </View>
      <View style={styles.info}>
        <AppText variant="bodyMedium" style={styles.name} numberOfLines={1}>
          {transaction.category_name}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
        {showDate ? (
          <AppText variant="caption" numberOfLines={1}>
            {formatDisplayDate(transaction.date)}
          </AppText>
        ) : null}
      </View>
      <View style={styles.amountWrap}>
        <AppText variant="amountSmall" color={amountColor} numberOfLines={1}>
          {prefix}
          {formatCurrency(transaction.amount, currency).replace(/^-/, '')}
        </AppText>
      </View>
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={() => {
          Haptics.selectionAsync();
          onPress();
        }}
        style={({ pressed }) => [styles.container, pressed && styles.pressed]}>
        {content}
      </Pressable>
    );
  }

  return <View style={styles.container}>{content}</View>;
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 13,
  },
  pressed: {
    opacity: 0.75,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: AppTheme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    borderWidth: 1,
  },
  info: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  name: {
    fontWeight: '600',
  },
  amountWrap: {
    flexShrink: 0,
    maxWidth: '36%',
    alignItems: 'flex-end',
  },
});
