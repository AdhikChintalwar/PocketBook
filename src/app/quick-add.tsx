import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AmountInput } from '@/components/AmountInput';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { CategoryPill } from '@/components/CategoryPill';
import { Input } from '@/components/Input';
import { AppColors } from '@/constants/colors';
import { paramString, parseTransactionType } from '@/constants/deepLinks';
import { Spacing } from '@/constants/layout';
import { useAppStore } from '@/store/useAppStore';
import { useAccountStore } from '@/store/useAccountStore';
import { useCategoryStore } from '@/store/useCategoryStore';
import { useTransactionStore } from '@/store/useTransactionStore';
import type { Category, TransactionType } from '@/types';
import { saveWithDuplicateCheck } from '@/utils/duplicateTransaction';
import { toDateString } from '@/utils/dates';

export default function QuickAddScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string; amount?: string; note?: string }>();
  const currency = useAppStore((s) => s.currency);
  const favoriteQuickAmounts = useAppStore((s) => s.favoriteQuickAmounts);
  const { add } = useTransactionStore();
  const { accounts, loadAccounts } = useAccountStore();
  const { loadByType } = useCategoryStore();

  const initialType = parseTransactionType(params.type);
  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState(paramString(params.amount));
  const [note, setNote] = useState(paramString(params.note));
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [accountId, setAccountId] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);

  const date = toDateString(new Date());

  const loadCategoriesForType = useCallback(
    async (nextType: TransactionType) => {
      const cats = await loadByType(nextType);
      setCategories(cats);
      setCategoryId(cats[0]?.id ?? null);
    },
    [loadByType],
  );

  useEffect(() => {
    async function bootstrap() {
      await loadAccounts();
      await loadCategoriesForType(initialType);
      setReady(true);
    }
    bootstrap();
  }, [initialType, loadAccounts, loadCategoriesForType]);

  useEffect(() => {
    if (accounts.length > 0 && accountId === null) {
      setAccountId(accounts[0].id);
    }
  }, [accounts, accountId]);

  const handleTypeChange = async (nextType: TransactionType) => {
    Haptics.selectionAsync();
    setType(nextType);
    await loadCategoriesForType(nextType);
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      next.amount = 'Enter an amount';
    }
    if (!categoryId) next.category = 'Choose a category';
    if (!accountId) next.account = 'Choose an account';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const goHome = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleCancel = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    goHome();
  };

  const handleSave = async () => {
    if (!validate() || !categoryId || !accountId) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    const input = {
      type,
      amount: parseFloat(amount),
      category_id: categoryId,
      account_id: accountId,
      date,
      note: note.trim() || null,
    };

    await saveWithDuplicateCheck(input, async () => {
      setSaving(true);
      try {
        await add(input);
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.replace('/(tabs)');
      } catch {
        Alert.alert('Error', 'Failed to save transaction.');
      } finally {
        setSaving(false);
      }
    });
  };

  if (!ready) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loading}>
          <AppText variant="caption">Loading...</AppText>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.topBar}>
            <Pressable onPress={handleCancel} hitSlop={12}>
              <AppText variant="body" color={AppColors.textSecondary} style={styles.cancelText}>
                Cancel
              </AppText>
            </Pressable>
          </View>

          <AppText variant="title" style={styles.title}>
            {type === 'expense' ? 'Quick Expense' : 'Quick Income'}
          </AppText>
          <AppText variant="caption" style={styles.subtitle}>
            Today · {date}
          </AppText>

          <View style={styles.typeToggle}>
            {(['expense', 'income'] as TransactionType[]).map((t) => (
              <Pressable
                key={t}
                onPress={() => handleTypeChange(t)}
                style={[styles.typeBtn, type === t && styles.typeBtnActive]}>
                <AppText
                  style={[styles.typeText, type === t && styles.typeTextActive]}
                  color={type === t ? '#fff' : AppColors.textSecondary}>
                  {t === 'expense' ? 'Expense' : 'Income'}
                </AppText>
              </Pressable>
            ))}
          </View>

          <AmountInput
            value={amount}
            onChangeValue={setAmount}
            currency={currency}
            error={errors.amount}
            quickAmounts={favoriteQuickAmounts}
            autoFocus={!paramString(params.amount)}
          />

          <AppText variant="caption" style={styles.fieldLabel}>
            Category
          </AppText>
          <View style={styles.pillGrid}>
            {categories.map((cat) => (
              <Pressable
                key={cat.id}
                onPress={() => {
                  Haptics.selectionAsync();
                  setCategoryId(cat.id);
                }}>
                <CategoryPill
                  name={cat.name}
                  icon={cat.icon}
                  color={cat.color}
                  selected={categoryId === cat.id}
                />
              </Pressable>
            ))}
          </View>
          {errors.category ? (
            <AppText variant="caption" color={AppColors.expense}>
              {errors.category}
            </AppText>
          ) : null}

          <AppText variant="caption" style={styles.fieldLabel}>
            Account
          </AppText>
          <View style={styles.pillGrid}>
            {accounts.map((acc) => (
              <Pressable
                key={acc.id}
                onPress={() => {
                  Haptics.selectionAsync();
                  setAccountId(acc.id);
                }}>
                <View style={[styles.accountPill, accountId === acc.id && styles.accountPillActive]}>
                  <AppText
                    style={[styles.accountText, accountId === acc.id && styles.accountTextActive]}>
                    {acc.name}
                  </AppText>
                </View>
              </Pressable>
            ))}
          </View>
          {errors.account ? (
            <AppText variant="caption" color={AppColors.expense}>
              {errors.account}
            </AppText>
          ) : null}

          <Input
            label="Note (optional)"
            placeholder="What was this for?"
            value={note}
            onChangeText={setNote}
          />

          <AppButton title="Save" onPress={handleSave} loading={saving} style={styles.saveBtn} />
          <AppButton title="Cancel" variant="ghost" onPress={handleCancel} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  flex: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginTop: Spacing.sm,
  },
  cancelText: {
    fontWeight: '500',
  },
  title: {
    marginTop: Spacing.sm,
  },
  subtitle: {
    marginTop: -8,
  },
  typeToggle: {
    flexDirection: 'row',
    backgroundColor: AppColors.card,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  typeBtnActive: {
    backgroundColor: AppColors.primary,
  },
  typeText: {
    fontWeight: '600',
    fontSize: 15,
  },
  typeTextActive: {
    color: '#fff',
  },
  fieldLabel: {
    fontWeight: '500',
    marginTop: 4,
  },
  pillGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  accountPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: AppColors.card,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  accountPillActive: {
    backgroundColor: AppColors.primary,
    borderColor: AppColors.primary,
  },
  accountText: {
    fontSize: 13,
    fontWeight: '500',
    color: AppColors.text,
  },
  accountTextActive: {
    color: '#fff',
  },
  saveBtn: {
    marginTop: Spacing.sm,
  },
});
