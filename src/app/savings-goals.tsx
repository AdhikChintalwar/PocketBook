import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Platform, Pressable, StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Input } from '@/components/Input';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen, useScreenInsets } from '@/components/Screen';
import { AppColors } from '@/constants/colors';
import { Spacing } from '@/constants/layout';
import {
  addContribution,
  addSavingsGoal,
  deleteSavingsGoal,
  getAllSavingsGoals,
  updateSavingsGoal,
} from '@/database/savingsGoalService';
import { useAppStore } from '@/store/useAppStore';
import type { SavingsGoal } from '@/types';
import { formatCurrency } from '@/utils/currency';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function getProgress(goal: SavingsGoal): number {
  if (goal.target_amount <= 0) return 0;
  return Math.min(goal.current_amount / goal.target_amount, 1);
}

function getPercentComplete(goal: SavingsGoal): number {
  return Math.round(getProgress(goal) * 100);
}

function getRemaining(goal: SavingsGoal): number {
  return Math.max(goal.target_amount - goal.current_amount, 0);
}

export default function SavingsGoalsScreen() {
  const currency = useAppStore((s) => s.currency);
  const { bottomPadding } = useScreenInsets();
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [targetDate, setTargetDate] = useState('');
  const [note, setNote] = useState('');
  const [contributingGoalId, setContributingGoalId] = useState<number | null>(null);
  const [contributionAmount, setContributionAmount] = useState('');

  const loadGoals = useCallback(async () => {
    const data = await getAllSavingsGoals();
    setGoals(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadGoals();
    }, [loadGoals]),
  );

  const resetForm = () => {
    setName('');
    setTargetAmount('');
    setCurrentAmount('0');
    setTargetDate('');
    setNote('');
    setEditing(null);
    setShowForm(false);
  };

  const startEdit = (goal: SavingsGoal) => {
    setContributingGoalId(null);
    setContributionAmount('');
    setEditing(goal);
    setName(goal.name);
    setTargetAmount(String(goal.target_amount));
    setCurrentAmount(String(goal.current_amount));
    setTargetDate(goal.target_date ?? '');
    setNote(goal.note ?? '');
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Validation', 'Goal name is required.');
      return;
    }
    const target = parseFloat(targetAmount);
    if (!target || target <= 0) {
      Alert.alert('Validation', 'Target amount must be greater than zero.');
      return;
    }
    const current = parseFloat(currentAmount) || 0;
    if (current < 0) {
      Alert.alert('Validation', 'Current amount cannot be negative.');
      return;
    }
    const trimmedDate = targetDate.trim();
    if (trimmedDate && !DATE_PATTERN.test(trimmedDate)) {
      Alert.alert('Validation', 'Target date must be YYYY-MM-DD.');
      return;
    }
    const input = {
      name: name.trim(),
      target_amount: target,
      current_amount: current,
      target_date: trimmedDate || null,
      note: note.trim() || null,
    };
    try {
      if (editing) {
        await updateSavingsGoal(editing.id, input);
      } else {
        await addSavingsGoal(input);
      }
      resetForm();
      await loadGoals();
    } catch {
      Alert.alert('Error', 'Failed to save savings goal.');
    }
  };

  const handleDelete = (goal: SavingsGoal) => {
    Alert.alert('Delete Goal', `Delete "${goal.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteSavingsGoal(goal.id);
            if (editing?.id === goal.id) {
              resetForm();
            }
            await loadGoals();
          } catch {
            Alert.alert('Error', 'Failed to delete savings goal.');
          }
        },
      },
    ]);
  };

  const submitContribution = async (goalId: number, rawAmount: string) => {
    const amount = parseFloat(rawAmount);
    if (!amount || amount <= 0) {
      Alert.alert('Validation', 'Enter a valid contribution amount.');
      return;
    }
    try {
      await addContribution(goalId, amount);
      setContributingGoalId(null);
      setContributionAmount('');
      await loadGoals();
    } catch {
      Alert.alert('Error', 'Failed to add contribution.');
    }
  };

  const handleAddContribution = (goal: SavingsGoal) => {
    if (Platform.OS === 'ios') {
      Alert.prompt(
        'Add Contribution',
        `Add to "${goal.name}"`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Add',
            onPress: (value?: string) => {
              void submitContribution(goal.id, value ?? '');
            },
          },
        ],
        'plain-text',
        '',
        'decimal-pad',
      );
      return;
    }
    setContributingGoalId(goal.id);
    setContributionAmount('');
  };

  const cancelContribution = () => {
    setContributingGoalId(null);
    setContributionAmount('');
  };

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.header}>
        <AppText variant="caption" muted>
          Tap a goal to edit. Long press to delete.
        </AppText>
        <AppButton
          title={showForm ? 'Cancel' : 'Add Goal'}
          variant={showForm ? 'ghost' : 'primary'}
          onPress={() => (showForm ? resetForm() : setShowForm(true))}
        />
      </View>

      {showForm ? (
        <View style={styles.form}>
          <Input label="Name" value={name} onChangeText={setName} placeholder="Goal name" />
          <Input
            label="Target Amount"
            value={targetAmount}
            onChangeText={setTargetAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />
          <Input
            label="Current Amount"
            value={currentAmount}
            onChangeText={setCurrentAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />
          <Input
            label="Target Date (optional)"
            value={targetDate}
            onChangeText={setTargetDate}
            placeholder="YYYY-MM-DD"
            autoCapitalize="none"
          />
          <Input
            label="Note (optional)"
            value={note}
            onChangeText={setNote}
            placeholder="What are you saving for?"
            multiline
          />
          <AppButton title={editing ? 'Update Goal' : 'Create Goal'} onPress={handleSave} />
        </View>
      ) : null}

      <FlatList
        style={styles.list}
        data={goals}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding }]}
        ListEmptyComponent={
          <EmptyState title="No savings goals" message="Add your first goal to start tracking." />
        }
        renderItem={({ item }) => {
          const percent = getPercentComplete(item);
          const remaining = getRemaining(item);
          const isContributing = contributingGoalId === item.id;

          return (
            <Card style={styles.goalCard}>
              <Pressable onPress={() => startEdit(item)} onLongPress={() => handleDelete(item)}>
                <View style={styles.goalHeader}>
                  <AppText variant="body" style={styles.goalName}>
                    {item.name}
                  </AppText>
                  {item.target_date ? (
                    <AppText variant="caption" muted>
                      by {item.target_date}
                    </AppText>
                  ) : null}
                </View>

                {item.note ? (
                  <AppText variant="caption" muted numberOfLines={2}>
                    {item.note}
                  </AppText>
                ) : null}

                <View style={styles.amountRow}>
                  <AppText variant="amountSmall">
                    {formatCurrency(item.current_amount, currency)}
                  </AppText>
                  <AppText variant="caption" muted>
                    of {formatCurrency(item.target_amount, currency)}
                  </AppText>
                </View>

                <ProgressBar progress={getProgress(item)} />

                <View style={styles.statsRow}>
                  <AppText variant="caption" style={styles.percentText}>
                    {percent}% complete
                  </AppText>
                  <AppText variant="caption" muted>
                    {formatCurrency(remaining, currency)} remaining
                  </AppText>
                </View>
              </Pressable>

              {isContributing ? (
                <View style={styles.contributionForm}>
                  <Input
                    label="Contribution Amount"
                    value={contributionAmount}
                    onChangeText={setContributionAmount}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                  />
                  <View style={styles.contributionActions}>
                    <AppButton title="Cancel" variant="ghost" onPress={cancelContribution} />
                    <AppButton
                      title="Add"
                      onPress={() => void submitContribution(item.id, contributionAmount)}
                    />
                  </View>
                </View>
              ) : (
                <AppButton
                  title="Add Contribution"
                  variant="secondary"
                  onPress={() => handleAddContribution(item)}
                />
              )}
            </Card>
          );
        }}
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
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm + 2,
    flexGrow: 1,
  },
  goalCard: {
    marginBottom: 0,
    gap: Spacing.sm + 2,
  },
  goalHeader: {
    gap: Spacing.xs,
  },
  goalName: {
    fontWeight: '600',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.md,
  },
  percentText: {
    fontWeight: '600',
    color: AppColors.primary,
  },
  contributionForm: {
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  contributionActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
});
