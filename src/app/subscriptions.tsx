import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  SectionList,
  StyleSheet,
  View,
  type SectionListRenderItem,
} from 'react-native';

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
  addSubscription,
  deleteSubscription,
  getAllSubscriptions,
  getNextSubscriptionPayment,
  getTotalMonthlySubscriptionCost,
  recordSubscriptionPayment,
  updateSubscription,
} from '@/database/subscriptionService';
import { useAccountStore } from '@/store/useAccountStore';
import { useAppStore } from '@/store/useAppStore';
import { useCategoryStore } from '@/store/useCategoryStore';
import type { BillingCycle, SubscriptionWithDetails } from '@/types';
import { formatCurrency } from '@/utils/currency';
import { formatDisplayDate, toDateString } from '@/utils/dates';
import { BILLING_CYCLES, monthlyEquivalent } from '@/utils/frequency';

type SubscriptionSection = {
  title: string;
  data: SubscriptionWithDetails[];
};

export default function SubscriptionsScreen() {
  const currency = useAppStore((s) => s.currency);
  const { bottomPadding } = useScreenInsets();
  const { accounts, loadAccounts } = useAccountStore();
  const { categories, loadCategories } = useCategoryStore();

  const [items, setItems] = useState<SubscriptionWithDetails[]>([]);
  const [totalMonthly, setTotalMonthly] = useState(0);
  const [nextPayment, setNextPayment] = useState<SubscriptionWithDetails | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<SubscriptionWithDetails | null>(null);

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [accountId, setAccountId] = useState<number | null>(null);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [nextPaymentDate, setNextPaymentDate] = useState(toDateString(new Date()));
  const [note, setNote] = useState('');
  const [isActive, setIsActive] = useState(true);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories],
  );

  const loadItems = useCallback(async () => {
    const [subs, monthlyTotal, upcoming] = await Promise.all([
      getAllSubscriptions(),
      getTotalMonthlySubscriptionCost(),
      getNextSubscriptionPayment(),
    ]);
    setItems(subs);
    setTotalMonthly(monthlyTotal);
    setNextPayment(upcoming);
  }, []);

  const loadData = useCallback(async () => {
    await Promise.all([loadItems(), loadAccounts(), loadCategories()]);
  }, [loadItems, loadAccounts, loadCategories]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  useEffect(() => {
    if (expenseCategories.length > 0 && categoryId === null) {
      setCategoryId(expenseCategories[0].id);
    }
  }, [expenseCategories, categoryId]);

  useEffect(() => {
    if (accounts.length > 0 && accountId === null) {
      setAccountId(accounts[0].id);
    }
  }, [accounts, accountId]);

  const sections = useMemo<SubscriptionSection[]>(() => {
    const active = items.filter((s) => s.is_active === 1);
    const inactive = items.filter((s) => s.is_active === 0);
    const result: SubscriptionSection[] = [];
    if (active.length > 0) result.push({ title: 'Active', data: active });
    if (inactive.length > 0) result.push({ title: 'Inactive', data: inactive });
    return result;
  }, [items]);

  const resetForm = () => {
    setName('');
    setAmount('');
    setCategoryId(expenseCategories[0]?.id ?? null);
    setAccountId(accounts[0]?.id ?? null);
    setBillingCycle('monthly');
    setNextPaymentDate(toDateString(new Date()));
    setNote('');
    setIsActive(true);
    setEditing(null);
    setShowForm(false);
  };

  const startEdit = (sub: SubscriptionWithDetails) => {
    setEditing(sub);
    setName(sub.name);
    setAmount(String(sub.amount));
    setCategoryId(sub.category_id);
    setAccountId(sub.account_id);
    setBillingCycle(sub.billing_cycle);
    setNextPaymentDate(sub.next_payment_date);
    setNote(sub.note ?? '');
    setIsActive(sub.is_active === 1);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Validation', 'Subscription name is required.');
      return;
    }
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
    if (!nextPaymentDate.trim()) {
      Alert.alert('Validation', 'Next payment date is required.');
      return;
    }

    const input = {
      name: name.trim(),
      amount: parsedAmount,
      category_id: categoryId,
      account_id: accountId,
      billing_cycle: billingCycle,
      next_payment_date: nextPaymentDate.trim(),
      note: note.trim() || null,
      is_active: isActive,
    };

    try {
      if (editing) {
        await updateSubscription(editing.id, input);
      } else {
        await addSubscription(input);
      }
      resetForm();
      await loadData();
    } catch {
      Alert.alert('Error', 'Failed to save subscription.');
    }
  };

  const handleDelete = (sub: SubscriptionWithDetails) => {
    Alert.alert('Delete Subscription', `Delete "${sub.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteSubscription(sub.id);
            if (editing?.id === sub.id) resetForm();
            await loadItems();
          } catch {
            Alert.alert('Error', 'Failed to delete subscription.');
          }
        },
      },
    ]);
  };

  const handleRecordPayment = (sub: SubscriptionWithDetails) => {
    Alert.alert(
      'Record Payment',
      `Record ${formatCurrency(sub.amount, currency)} payment for "${sub.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Record',
          onPress: async () => {
            try {
              await recordSubscriptionPayment(sub.id);
              await loadData();
            } catch {
              Alert.alert('Error', 'Failed to record payment.');
            }
          },
        },
      ],
    );
  };

  const renderForm = () => (
    <View style={styles.form}>
      <Input label="Name" value={name} onChangeText={setName} placeholder="Netflix, Spotify..." />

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
        {expenseCategories.map((cat) => (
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
        Billing Cycle
      </AppText>
      <View style={styles.chipRow}>
        {BILLING_CYCLES.map((cycle) => (
          <Pressable
            key={cycle}
            onPress={() => setBillingCycle(cycle)}
            style={[styles.chip, billingCycle === cycle && styles.chipActive]}>
            <AppText
              variant="caption"
              color={billingCycle === cycle ? '#fff' : AppColors.textSecondary}
              style={styles.chipText}>
              {cycle}
            </AppText>
          </Pressable>
        ))}
      </View>

      <Input
        label="Next Payment Date (YYYY-MM-DD)"
        value={nextPaymentDate}
        onChangeText={setNextPaymentDate}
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
            Inactive
          </AppText>
        </Pressable>
      </View>

      <AppButton
        title={editing ? 'Update Subscription' : 'Create Subscription'}
        onPress={handleSave}
      />
    </View>
  );

  const renderSubscriptionItem: SectionListRenderItem<
    SubscriptionWithDetails,
    SubscriptionSection
  > = ({ item, section }) => {
    const isActiveSection = section.title === 'Active';

    return (
      <Card style={styles.itemCard}>
        <Pressable onPress={() => startEdit(item)} style={styles.itemBody}>
          <View style={styles.itemHeader}>
            <AppText variant="body" style={styles.itemName}>
              {item.name}
            </AppText>
            <AppText variant="amountSmall" color={AppColors.expense} numberOfLines={1} adjustsFontSizeToFit>
              {formatCurrency(item.amount, currency)}
            </AppText>
          </View>

          <CategoryPill name={item.category_name} color={item.category_color} />

          <AppText variant="caption" muted>
            {item.account_name} · {item.billing_cycle} ·{' '}
            {formatCurrency(monthlyEquivalent(item.amount, item.billing_cycle), currency)}/mo
          </AppText>
          <AppText variant="caption" muted>
            Next payment {formatDisplayDate(item.next_payment_date)}
          </AppText>
          {item.note ? (
            <AppText variant="caption" muted numberOfLines={1}>
              {item.note}
            </AppText>
          ) : null}
        </Pressable>

        <View style={styles.itemActions}>
          {isActiveSection ? (
            <AppButton
              title="Record Payment"
              variant="secondary"
              onPress={() => handleRecordPayment(item)}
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
    );
  };

  const listHeader = (
    <View style={styles.headerBlock}>
      <Card style={styles.summaryCard}>
        <AppText variant="caption" muted>
          Total monthly cost
        </AppText>
        <AppText variant="amount" style={styles.summaryAmount}>
          {formatCurrency(totalMonthly, currency)}
        </AppText>
        <View style={styles.summaryDivider} />
        <AppText variant="caption" muted>
          Next payment
        </AppText>
        {nextPayment ? (
          <AppText variant="body" style={styles.nextPaymentText}>
            {nextPayment.name} · {formatDisplayDate(nextPayment.next_payment_date)}
          </AppText>
        ) : (
          <AppText variant="caption" muted>
            No upcoming payments
          </AppText>
        )}
      </Card>

      <View style={styles.header}>
        <AppText variant="caption" muted>
          Tap a subscription to edit. Record payments to create transactions and advance dates.
        </AppText>
        <AppButton
          title={showForm ? 'Cancel' : 'Add Subscription'}
          variant={showForm ? 'ghost' : 'primary'}
          onPress={() => (showForm ? resetForm() : setShowForm(true))}
        />
      </View>

      {showForm ? renderForm() : null}
    </View>
  );

  if (items.length === 0) {
    return (
      <Screen scroll={false} padded={false}>
        <FlatList
          style={styles.list}
          data={[]}
          keyExtractor={() => 'empty'}
          ListHeaderComponent={listHeader}
          contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding }]}
          ListEmptyComponent={
            <EmptyState
              title="No subscriptions"
              message="Track recurring services and their monthly cost."
            />
          }
          renderItem={() => null}
        />
      </Screen>
    );
  }

  return (
    <Screen scroll={false} padded={false}>
      <SectionList
        style={styles.list}
        sections={sections}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding }]}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={listHeader}
        renderSectionHeader={({ section: { title } }) => (
          <AppText variant="caption" style={styles.sectionTitle}>
            {title}
          </AppText>
        )}
        renderItem={renderSubscriptionItem}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerBlock: {
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  summaryCard: {
    gap: Spacing.xs,
  },
  summaryAmount: {
    color: AppColors.expense,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: AppColors.border,
    marginVertical: Spacing.sm,
  },
  nextPaymentText: {
    fontWeight: '600',
  },
  header: {
    gap: Spacing.md,
  },
  form: {
    gap: Spacing.md,
  },
  label: {
    fontWeight: '500',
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
  sectionTitle: {
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: AppColors.textSecondary,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  itemCard: {
    gap: Spacing.md,
    marginBottom: Spacing.sm + 2,
  },
  itemBody: {
    gap: Spacing.sm,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.md,
  },
  itemName: {
    fontWeight: '600',
    flex: 1,
    minWidth: 0,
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
