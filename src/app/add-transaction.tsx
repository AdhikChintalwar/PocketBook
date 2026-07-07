import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AmountInput } from '@/components/AmountInput';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { CategoryPill } from '@/components/CategoryPill';
import { Input } from '@/components/Input';
import { ReceiptAttachment } from '@/components/ReceiptAttachment';
import { AppColors } from '@/constants/colors';
import { useAppStore } from '@/store/useAppStore';
import { useAccountStore } from '@/store/useAccountStore';
import { useCategoryStore } from '@/store/useCategoryStore';
import { useTransactionStore } from '@/store/useTransactionStore';
import type { Category, TransactionType } from '@/types';
import { saveWithDuplicateCheck } from '@/utils/duplicateTransaction';
import { toDateString } from '@/utils/dates';

export default function AddTransactionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string; amount?: string; note?: string }>();
  const currency = useAppStore((s) => s.currency);
  const favoriteQuickAmounts = useAppStore((s) => s.favoriteQuickAmounts);
  const { add } = useTransactionStore();
  const { accounts, loadAccounts } = useAccountStore();
  const { loadByType } = useCategoryStore();

  const [type, setType] = useState<TransactionType>(
    params.type === 'income' ? 'income' : 'expense',
  );
  const [amount, setAmount] = useState(params.amount ? String(params.amount) : '');
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [accountId, setAccountId] = useState<number | null>(null);
  const [date, setDate] = useState(toDateString(new Date()));
  const [note, setNote] = useState(params.note ? String(params.note) : '');
  const [receiptUri, setReceiptUri] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    loadByType(type).then((cats) => {
      setCategories(cats);
      setCategoryId(null);
    });
  }, [type, loadByType]);

  useEffect(() => {
    if (accounts.length > 0 && accountId === null) {
      setAccountId(accounts[0].id);
    }
  }, [accounts, accountId]);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      next.amount = 'Amount is required';
    }
    if (!categoryId) next.category = 'Category is required';
    if (!accountId) next.account = 'Account is required';
    if (!date.trim()) next.date = 'Date is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!validate() || !categoryId || !accountId) return;

    const input = {
      type,
      amount: parseFloat(amount),
      category_id: categoryId,
      account_id: accountId,
      date,
      note: note.trim() || null,
      receipt_image_uri: receiptUri,
    };

    await saveWithDuplicateCheck(input, async () => {
      setSaving(true);
      try {
        await add(input);
        router.back();
      } catch {
        Alert.alert('Error', 'Failed to save transaction.');
      } finally {
        setSaving(false);
      }
    });
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      <View style={styles.typeToggle}>
        {(['expense', 'income'] as TransactionType[]).map((t) => (
          <Pressable
            key={t}
            onPress={() => setType(t)}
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
        autoFocus={!params.amount}
      />

      <AppText variant="caption" style={styles.fieldLabel}>
        Category
      </AppText>
      <View style={styles.pillGrid}>
        {categories.map((cat) => (
          <Pressable key={cat.id} onPress={() => setCategoryId(cat.id)}>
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
          <Pressable key={acc.id} onPress={() => setAccountId(acc.id)}>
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
        label="Date (YYYY-MM-DD)"
        placeholder="2026-07-06"
        value={date}
        onChangeText={setDate}
        error={errors.date}
      />

      <Input
        label="Note (optional)"
        placeholder="Add a note..."
        value={note}
        onChangeText={setNote}
      />

      <ReceiptAttachment value={receiptUri} onChange={setReceiptUri} />

      <AppButton title="Save Transaction" onPress={handleSave} loading={saving} style={styles.saveBtn} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  content: {
    padding: 20,
    gap: 16,
    paddingBottom: 40,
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
    marginTop: 8,
  },
});
