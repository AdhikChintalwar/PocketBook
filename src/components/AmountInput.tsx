import * as Haptics from 'expo-haptics';
import { useMemo } from 'react';
import {
  InputAccessoryView,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { AppText } from '@/components/AppText';
import { AppColors } from '@/constants/colors';
import { AppTheme } from '@/constants/theme';
import { getCurrencySymbol } from '@/utils/currency';

const ACCESSORY_ID = 'pennypilot-amount-accessory';

export const QUICK_AMOUNTS = [5, 10, 15, 20, 25, 50, 100] as const;

interface AmountInputProps extends Omit<TextInputProps, 'value' | 'onChangeText' | 'keyboardType'> {
  value: string;
  onChangeValue: (value: string) => void;
  currency?: string;
  error?: string;
  quickAmounts?: readonly number[];
}

function sanitizeAmountInput(text: string): string {
  const cleaned = text.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('')}`;
}

export function AmountInput({
  value,
  onChangeValue,
  currency = 'USD',
  error,
  quickAmounts = QUICK_AMOUNTS,
  ...props
}: AmountInputProps) {
  const symbol = getCurrencySymbol(currency);

  const accessory = useMemo(
    () => (
      <InputAccessoryView nativeID={ACCESSORY_ID}>
        <View style={styles.accessory}>
          <View style={styles.accessoryAmounts}>
            {quickAmounts.map((quick) => (
              <Pressable
                key={quick}
                onPress={() => {
                  Haptics.selectionAsync();
                  onChangeValue(String(quick));
                }}
                style={styles.accessoryChip}>
                <AppText variant="caption" style={styles.accessoryChipText}>
                  {symbol}
                  {quick}
                </AppText>
              </Pressable>
            ))}
          </View>
          <Pressable
            onPress={() => Keyboard.dismiss()}
            style={styles.doneBtn}
            hitSlop={8}>
            <AppText style={styles.doneText}>Done</AppText>
          </Pressable>
        </View>
      </InputAccessoryView>
    ),
    [currency, onChangeValue, quickAmounts, symbol],
  );

  const handleQuickAmount = (quick: number) => {
    Haptics.selectionAsync();
    onChangeValue(String(quick));
  };

  const handleChange = (text: string) => {
    onChangeValue(sanitizeAmountInput(text));
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="caption" style={styles.label}>
        Amount
      </AppText>

      <View style={[styles.inputRow, error && styles.inputError]}>
        <AppText style={styles.currencySymbol}>{symbol}</AppText>
        <TextInput
          style={styles.input}
          placeholder="0.00"
          placeholderTextColor={AppColors.textMuted}
          keyboardType="decimal-pad"
          inputMode="decimal"
          returnKeyType="done"
          value={value}
          onChangeText={handleChange}
          inputAccessoryViewID={Platform.OS === 'ios' ? ACCESSORY_ID : undefined}
          {...props}
        />
      </View>

      {Platform.OS === 'ios' ? accessory : null}

      <AppText variant="caption" style={styles.shortcutLabel}>
        Quick amounts
      </AppText>
      <View style={styles.quickRow}>
        {quickAmounts.map((quick) => {
          const selected = value === String(quick);
          return (
            <Pressable
              key={quick}
              onPress={() => handleQuickAmount(quick)}
              style={[styles.quickChip, selected && styles.quickChipSelected]}>
              <AppText
                variant="caption"
                color={selected ? '#FFFFFF' : AppColors.text}
                style={styles.quickChipText}>
                {symbol}
                {quick}
              </AppText>
            </Pressable>
          );
        })}
        <Pressable
          onPress={() => {
            Haptics.selectionAsync();
            onChangeValue('');
          }}
          style={styles.quickChip}>
          <AppText variant="caption" color={AppColors.textSecondary} style={styles.quickChipText}>
            Clear
          </AppText>
        </Pressable>
      </View>

      {error ? (
        <AppText variant="caption" color={AppColors.expense}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  label: {
    fontWeight: '500',
    color: AppColors.textSecondary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppColors.card,
    borderWidth: 1,
    borderColor: AppColors.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    minHeight: 56,
  },
  inputError: {
    borderColor: AppColors.expense,
  },
  currencySymbol: {
    fontSize: 28,
    fontWeight: '600',
    color: AppColors.textSecondary,
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 32,
    fontWeight: '700',
    color: AppColors.text,
    paddingVertical: 10,
    letterSpacing: -0.5,
  },
  shortcutLabel: {
    fontWeight: '500',
    marginTop: 4,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: AppColors.card,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  quickChipSelected: {
    backgroundColor: AppColors.navy,
    borderColor: AppColors.navy,
  },
  quickChipText: {
    fontWeight: '600',
  },
  accessory: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: AppColors.card,
    borderTopWidth: 1,
    borderTopColor: AppColors.border,
    paddingHorizontal: 8,
    paddingVertical: 8,
    gap: 8,
  },
  accessoryAmounts: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  accessoryChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: AppColors.goldMuted,
  },
  accessoryChipText: {
    fontWeight: '600',
    color: AppColors.navy,
  },
  doneBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexShrink: 0,
  },
  doneText: {
    color: AppColors.gold,
    fontSize: 16,
    fontWeight: '600',
  },
});
