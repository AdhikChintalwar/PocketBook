import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { CategoryPill } from '@/components/CategoryPill';
import { EmptyState } from '@/components/EmptyState';
import { Input } from '@/components/Input';
import { Screen, useScreenInsets } from '@/components/Screen';
import { AppColors } from '@/constants/colors';
import { Spacing } from '@/constants/layout';
import {
  addRecurring,
  addRecurringNow,
  deleteRecurring,
  getAllRecurring,
  updateRecurring,
} from '@/database/recurringService';
import { useAccountStore } from '@/store/useAccountStore';
import { useAppStore } from '@/store/useAppStore';
import { useCategoryStore } from '@/store/useCategoryStore';
import type { Category, RecurringFrequency, RecurringWithDetails, TransactionType } from '@/types';
import { formatCurrency } from '@/utils/currency';
import { formatDisplayDate, toDateString } from '@/utils/dates';
import { RECURRING_FREQUENCIES } from '@/utils/frequency';

export default function RecurringScreen() {
  const currency = useAppStore((s) => s.currency);
  const { bottomPadding } = useScreenInsets();
  const { accounts, loadAccounts } = useAccountStore();
  const { loadByType } = useCategoryStore();

  const [items, setItems] = useState<RecurringWithDetails[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<RecurringWithDetails | null>(null);

  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [accountId, setAccountId] = useState<number | null>(null);
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [nextDueDate, setNextDueDate] = useState(toDateString(new Date()));
  const [note, setNote] = useState('');
  const [isActive, setIsActive] = useState(true);

  const loadItems = useCallback(async () => {
    const data = await getAllRecurring();
    setItems(data);
  }, []);

  const loadData = useCallback(async () => {
    await Promise.all([loadItems(), loadAccounts()]);
  }, [loadItems, loadAccounts]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  useEffect(() => {
    loadByType(type).then((cats) => {
      setCategories(cats);
      setCategoryId((prev) => {
        if (prev !== null && cats.some((c) => c.id === prev)) return prev;
        return cats[0]?.id ?? null;
      });
    });
  }, [type, loadByType]);

  useEffect(() => {
    if (accounts.length > 0 && accountId === null) {
      setAccountId(accounts[0].id);
    }
  }, [accounts, accountId]);

  const resetForm = () => {
    setType('expense');
    setAmount('');
    setCategoryId(categories[0]?.id ?? null);
    setAccountId(accounts[0]?.id ?? null);
    setFrequency('monthly');
    setNextDueDate(toDateString(new Date()));
    setNote('');
    setIsActive(true);
    setEditing(null);
    setShowForm(false);
  };

  const startEdit = (item: RecurringWithDetails) => {
    setEditing(item);
    setType(item.type);
    setAmount(String(item.amount));
    setCategoryId(item.category_id);
    setAccountId(item.account_id);
    setFrequency(item.frequency);
    setNextDueDate(item.next_due_date);
    setNote(item.note ?? '');
    setIsActive(item.is_active === 1);
    setShowForm(true);
  };

  const handleSave = async () => {
    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Validation', 'Enter a valid amount.');
      return;
    }
    if (!categoryId) {
      Alert.alert('Validation', 'Select a category.');
      return;
    }
    if (!accountId) {
      Alert.alert('Validation', 'Select an account.');
      return;
    }
    if (!nextDueDate.trim()) {
      Alert.alert('Validation', 'Next due date is required.');
      return;
    }

    const input = {
      type,
      amount: parsedAmount,
      category_id: categoryId,
      account_id: accountId,
      note: note.trim() || null,
      frequency,
      next_due_date: nextDueDate.trim(),
      is_active: isActive,
    };

    try {
      if (editing) {
        await updateRecurring(editing.id, input);
      } else {
        await addRecurring(input);
      }
      resetForm();
      await loadData();
    } catch {
      Alert.alert('Error', 'Failed to save recurring transaction.');
    }
  };

  const handleDelete = (item: RecurringWithDetails) => {
    Alert.alert('Delete Recurring', `Delete this ${item.type} recurring entry?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteRecurring(item.id);
            if (editing?.id === item.id) resetForm();
            await loadItems();
          } catch {
            Alert.alert('Error', 'Failed to delete recurring transaction.');
          }
        },
      },
    ]);
  };

  const handleAddNow = (item: RecurringWithDetails) => {
    Alert.alert(
      'Add Now',
      `Create a ${item.type} transaction for ${formatCurrency(item.amount, currency)}?`,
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

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.header}>
        <AppText variant="caption" muted>
          Tap an item to edit. Use Add Now to post a transaction and advance the due date.
        </AppText>
        <AppButton
          title={showForm ? 'Cancel' : 'Add Recurring'}
          variant={showForm ? 'ghost' : 'primary'}
          onPress={() => (showForm ? resetForm() : setShowForm(true))}
        />
      </View>

      {showForm ? (
        <View style={styles.form}>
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

          <Input
            label="Amount"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />

          <AppText variant="caption" style={styles.label}>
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

          <AppText variant="caption" style={styles.label}>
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

          <AppText variant="caption" style={styles.label}>
            Frequency
          </AppText>
          <View style={styles.chipRow}>
            {RECURRING_FREQUENCIES.map((f) => (
              <Pressable
                key={f}
                onPress={() => setFrequency(f)}
                style={[styles.chip, frequency === f && styles.chipActive]}>
                <AppText
                  variant="caption"
                  color={frequency === f ? '#fff' : AppColors.textSecondary}
                  style={styles.chipText}>
                  {f}
                </AppText>
              </Pressable>
            ))}
          </View>

          <Input
            label="Next Due Date (YYYY-MM-DD)"
            value={nextDueDate}
            onChangeText={setNextDueDate}
            placeholder="2026-07-06"
          />

          <Input
            label="Note (optional)"
            value={note}
            onChangeText={setNote}
            placeholder="Add a note..."
          />

          <AppText variant="caption" style={styles.label}>
            Status
          </AppText>
          <View style={styles.chipRow}>
            <Pressable
              onPress={() => setIsActive(true)}
              style={[styles.chip, isActive && styles.chipActive]}>
              <AppText
                variant="caption"
                color={isActive ? '#fff' : AppColors.textSecondary}
                style={styles.chipText}>
                Active
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => setIsActive(false)}
              style={[styles.chip, !isActive && styles.chipActive]}>
              <AppText
                variant="caption"
                color={!isActive ? '#fff' : AppColors.textSecondary}
                style={styles.chipText}>
                Paused
              </AppText>
            </Pressable>
          </View>

          <AppButton
            title={editing ? 'Update Recurring' : 'Create Recurring'}
            onPress={handleSave}
          />
        </View>
      ) : null}

      <FlatList
        style={styles.list}
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding }]}
        ListEmptyComponent={
          <EmptyState
            title="No recurring transactions"
            message="Add recurring income or expenses to automate tracking."
          />
        }
        renderItem={({ item }) => (
          <Card style={styles.itemCard}>
            <Pressable onPress={() => startEdit(item)} style={styles.itemBody}>
              <View style={styles.itemHeader}>
                <CategoryPill name={item.category_name} color={item.category_color} />
                <View style={[styles.statusBadge, item.is_active === 0 && styles.statusPaused]}>
                  <AppText variant="caption" style={styles.statusText}>
                    {item.is_active === 1 ? 'Active' : 'Paused'}
                  </AppText>
                </View>
              </View>

              <View style={styles.itemRow}>
                <View style={styles.itemMeta}>
                  <AppText variant="body" style={styles.itemAccount}>
                    {item.account_name}
                  </AppText>
                  <AppText variant="caption" muted>
                    {item.frequency} · due {formatDisplayDate(item.next_due_date)}
                  </AppText>
                  {item.note ? (
                    <AppText variant="caption" muted numberOfLines={1}>
                      {item.note}
                    </AppText>
                  ) : null}
                </View>
                <AppText
                  variant="amountSmall"
                  color={item.type === 'income' ? AppColors.income : AppColors.expense}
                  numberOfLines={1}
                  adjustsFontSizeToFit>
                  {item.type === 'income' ? '+' : '-'}
                  {formatCurrency(item.amount, currency)}
                </AppText>
              </View>
            </Pressable>

            <View style={styles.itemActions}>
              {item.is_active === 1 ? (
                <AppButton
                  title="Add Now"
                  variant="secondary"
                  onPress={() => handleAddNow(item)}
                  style={styles.actionBtn}
                />
              ) : null}
              <AppButton
                title="Delete"
                variant="ghost"
                onPress={() => handleDelete(item)}
                style={styles.actionBtn}
              />
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },
  form: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  label: {
    fontWeight: '500',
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
  pillGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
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
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: AppColors.card,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  chipActive: {
    backgroundColor: AppColors.primary,
    borderColor: AppColors.primary,
  },
  chipText: {
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm + 2,
    flexGrow: 1,
  },
  itemCard: {
    gap: Spacing.md,
  },
  itemBody: {
    gap: Spacing.sm,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: AppColors.incomeLight,
  },
  statusPaused: {
    backgroundColor: AppColors.border,
  },
  statusText: {
    fontWeight: '600',
    color: AppColors.textSecondary,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  itemMeta: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  itemAccount: {
    fontWeight: '600',
  },
  itemActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 10,
  },
});
