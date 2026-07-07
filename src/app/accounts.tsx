import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Input } from '@/components/Input';
import { Screen, useScreenInsets } from '@/components/Screen';
import { AppColors } from '@/constants/colors';
import { useAccountStore } from '@/store/useAccountStore';
import { useAppStore } from '@/store/useAppStore';
import type { Account } from '@/types';
import { formatCurrency } from '@/utils/currency';

const ACCOUNT_TYPES = ['cash', 'bank', 'credit', 'savings'] as const;

export default function AccountsScreen() {
  const currency = useAppStore((s) => s.currency);
  const { bottomPadding } = useScreenInsets();
  const { accounts, loadAccounts, add, update, remove } = useAccountStore();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<string>('cash');
  const [openingBalance, setOpeningBalance] = useState('0');

  useFocusEffect(
    useCallback(() => {
      loadAccounts();
    }, [loadAccounts]),
  );

  const resetForm = () => {
    setName('');
    setType('cash');
    setOpeningBalance('0');
    setEditing(null);
    setShowForm(false);
  };

  const startEdit = (account: Account) => {
    setEditing(account);
    setName(account.name);
    setType(account.type);
    setOpeningBalance(String(account.opening_balance));
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Validation', 'Account name is required.');
      return;
    }
    const balance = parseFloat(openingBalance) || 0;
    try {
      if (editing) {
        await update(editing.id, name.trim(), type, balance, editing.currency);
      } else {
        await add(name.trim(), type, balance, currency);
      }
      resetForm();
    } catch {
      Alert.alert('Error', 'Failed to save account.');
    }
  };

  const handleDelete = (account: Account) => {
    Alert.alert('Delete Account', `Delete "${account.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await remove(account.id);
          } catch (error) {
            Alert.alert(
              'Cannot Delete',
              error instanceof Error ? error.message : 'This account has transactions.',
            );
          }
        },
      },
    ]);
  };

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.header}>
        <AppText variant="caption" muted>
          Tap an account to edit. Accounts with transactions cannot be deleted.
        </AppText>
        <AppButton
          title={showForm ? 'Cancel' : 'Add Account'}
          variant={showForm ? 'ghost' : 'primary'}
          onPress={() => (showForm ? resetForm() : setShowForm(true))}
        />
      </View>

      {showForm ? (
        <View style={styles.form}>
          <Input label="Name" value={name} onChangeText={setName} placeholder="Account name" />
          <AppText variant="caption" style={styles.label}>
            Type
          </AppText>
          <View style={styles.typeRow}>
            {ACCOUNT_TYPES.map((t) => (
              <Pressable
                key={t}
                onPress={() => setType(t)}
                style={[styles.typeChip, type === t && styles.typeChipActive]}>
                <AppText
                  variant="caption"
                  color={type === t ? '#fff' : AppColors.textSecondary}
                  style={styles.chipText}>
                  {t}
                </AppText>
              </Pressable>
            ))}
          </View>
          <Input
            label="Opening Balance"
            value={openingBalance}
            onChangeText={setOpeningBalance}
            keyboardType="decimal-pad"
          />
          <AppButton title={editing ? 'Update Account' : 'Create Account'} onPress={handleSave} />
        </View>
      ) : null}

      <FlatList
        style={styles.list}
        data={accounts}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding }]}
        ListEmptyComponent={
          <EmptyState title="No accounts" message="Add your first account to get started." />
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => startEdit(item)} onLongPress={() => handleDelete(item)}>
            <Card style={styles.accountCard}>
              <View style={styles.accountRow}>
                <View>
                  <AppText variant="body" style={styles.accountName}>
                    {item.name}
                  </AppText>
                  <AppText variant="caption">{item.type}</AppText>
                </View>
                <View style={styles.balanceCol}>
                  <AppText variant="amountSmall" numberOfLines={1} adjustsFontSizeToFit>
                    {formatCurrency(item.current_balance, item.currency)}
                  </AppText>
                  <AppText variant="caption">current</AppText>
                </View>
              </View>
            </Card>
          </Pressable>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 12,
  },
  form: {
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 12,
  },
  label: {
    fontWeight: '500',
  },
  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: AppColors.card,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  typeChipActive: {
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
    paddingHorizontal: 20,
    gap: 10,
    flexGrow: 1,
  },
  accountCard: {
    marginBottom: 0,
  },
  accountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  accountName: {
    fontWeight: '600',
    flex: 1,
    minWidth: 0,
  },
  balanceCol: {
    alignItems: 'flex-end',
    gap: 2,
    flexShrink: 0,
    maxWidth: '45%',
  },
});
