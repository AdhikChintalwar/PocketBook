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

export default function EditTransactionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { getById, update, remove } = useTransactionStore();
  const currency = useAppStore((s) => s.currency);
  const favoriteQuickAmounts = useAppStore((s) => s.favoriteQuickAmounts);
  const { accounts, loadAccounts } = useAccountStore();
  const { loadByType } = useCategoryStore();

  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [accountId, setAccountId] = useState<number | null>(null);
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [receiptUri, setReceiptUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    loadByType(type).then(setCategories);
  }, [type, loadByType]);

  useEffect(() => {
    async function load() {
      if (!id) return;
      const tx = await getById(Number(id));
      if (!tx) {
        Alert.alert('Not found', 'Transaction could not be found.');
        router.back();
        return;
      }
      setType(tx.type);
      setAmount(String(tx.amount));
      setCategoryId(tx.category_id);
      setAccountId(tx.account_id);
      setDate(tx.date);
      setNote(tx.note ?? '');
      setReceiptUri(tx.receipt_image_uri ?? null);
      setLoading(false);
    }
    load();
  }, [getById, id, router]);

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
    if (!validate() || !categoryId || !accountId || !id) return;

    setSaving(true);
    try {
      await update(Number(id), {
        type,
        amount: parseFloat(amount),
        category_id: categoryId,
        account_id: accountId,
        date,
        note: note.trim() || null,
        receipt_image_uri: receiptUri,
      });
      router.back();
    } catch {
      Alert.alert('Error', 'Failed to update transaction.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Transaction', 'Are you sure you want to delete this transaction?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await remove(Number(id));
            router.back();
          } catch {
            Alert.alert('Error', 'Failed to delete transaction.');
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <AppText variant="caption">Loading...</AppText>
      </View>
    );
  }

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

      <Input label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} error={errors.date} />
      <Input label="Note (optional)" value={note} onChangeText={setNote} />

      <ReceiptAttachment value={receiptUri} onChange={setReceiptUri} />

      <AppButton title="Save Changes" onPress={handleSave} loading={saving} />
      <AppButton title="Delete Transaction" variant="danger" onPress={handleDelete} />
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
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AppColors.background,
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
});
