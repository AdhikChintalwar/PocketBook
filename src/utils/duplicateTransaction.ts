import { Alert } from 'react-native';

import { findDuplicateTransaction } from '@/database/transactionService';
import type { CreateTransactionInput } from '@/database/transactionService';

export async function saveWithDuplicateCheck(
  input: CreateTransactionInput,
  onSave: () => void | Promise<void>,
): Promise<void> {
  const duplicate = await findDuplicateTransaction(input);
  if (!duplicate) {
    await onSave();
    return;
  }

  Alert.alert(
    'Duplicate Transaction',
    'This looks like a duplicate transaction. Save anyway?',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Save Anyway',
        onPress: () => {
          void onSave();
        },
      },
    ],
  );
}
