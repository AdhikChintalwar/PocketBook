import { getDb, nowIso } from '@/database/db';
import { addTransaction } from '@/database/transactionService';
import type { RecurringFrequency, RecurringWithDetails, TransactionType } from '@/types';
import { advanceDueDate } from '@/utils/frequency';
import { toDateString } from '@/utils/dates';
import { addDays, format, parseISO } from 'date-fns';

const SELECT = `
  SELECT r.*, c.name AS category_name, c.color AS category_color, a.name AS account_name
  FROM recurring_transactions r
  JOIN categories c ON c.id = r.category_id
  JOIN accounts a ON a.id = r.account_id
`;

export async function getAllRecurring(): Promise<RecurringWithDetails[]> {
  const db = await getDb();
  return db.getAllAsync<RecurringWithDetails>(
    `${SELECT} ORDER BY r.next_due_date ASC, r.id ASC`,
  );
}

export async function getUpcomingRecurring(days = 7): Promise<RecurringWithDetails[]> {
  const db = await getDb();
  const today = toDateString(new Date());
  const end = format(addDays(new Date(), days), 'yyyy-MM-dd');
  return db.getAllAsync<RecurringWithDetails>(
    `${SELECT}
     WHERE r.is_active = 1 AND r.next_due_date >= ? AND r.next_due_date <= ?
     ORDER BY r.next_due_date ASC`,
    today,
    end,
  );
}

export async function getRecurringById(id: number): Promise<RecurringWithDetails | null> {
  const db = await getDb();
  return db.getFirstAsync<RecurringWithDetails>(`${SELECT} WHERE r.id = ?`, id);
}

export interface RecurringInput {
  type: TransactionType;
  amount: number;
  category_id: number;
  account_id: number;
  note?: string | null;
  frequency: RecurringFrequency;
  next_due_date: string;
  is_active?: boolean;
}

export async function addRecurring(input: RecurringInput): Promise<number> {
  const db = await getDb();
  const now = nowIso();
  const result = await db.runAsync(
    `INSERT INTO recurring_transactions
     (type, amount, category_id, account_id, note, frequency, next_due_date, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    input.type,
    input.amount,
    input.category_id,
    input.account_id,
    input.note ?? null,
    input.frequency,
    input.next_due_date,
    input.is_active === false ? 0 : 1,
    now,
    now,
  );
  return result.lastInsertRowId;
}

export async function updateRecurring(id: number, input: RecurringInput): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  await db.runAsync(
    `UPDATE recurring_transactions SET
     type = ?, amount = ?, category_id = ?, account_id = ?, note = ?,
     frequency = ?, next_due_date = ?, is_active = ?, updated_at = ?
     WHERE id = ?`,
    input.type,
    input.amount,
    input.category_id,
    input.account_id,
    input.note ?? null,
    input.frequency,
    input.next_due_date,
    input.is_active === false ? 0 : 1,
    now,
    id,
  );
}

export async function deleteRecurring(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM recurring_transactions WHERE id = ?', id);
}

export async function addRecurringNow(id: number): Promise<number> {
  const recurring = await getRecurringById(id);
  if (!recurring) throw new Error('Recurring transaction not found');

  const txId = await addTransaction({
    type: recurring.type,
    amount: recurring.amount,
    category_id: recurring.category_id,
    account_id: recurring.account_id,
    date: toDateString(new Date()),
    note: recurring.note ?? `Recurring: ${recurring.category_name}`,
  });

  const db = await getDb();
  const nextDate = advanceDueDate(recurring.next_due_date, recurring.frequency);
  const advanced =
    parseISO(nextDate) <= new Date()
      ? advanceDueDate(toDateString(new Date()), recurring.frequency)
      : nextDate;

  await db.runAsync(
    'UPDATE recurring_transactions SET next_due_date = ?, updated_at = ? WHERE id = ?',
    advanced,
    nowIso(),
    id,
  );

  return txId;
}

export async function toggleRecurringActive(id: number, isActive: boolean): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE recurring_transactions SET is_active = ?, updated_at = ? WHERE id = ?',
    isActive ? 1 : 0,
    nowIso(),
    id,
  );
}
