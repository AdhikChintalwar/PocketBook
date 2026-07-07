import { getDb, nowIso } from '@/database/db';
import { addTransaction } from '@/database/transactionService';
import type { BillingCycle, SubscriptionWithDetails } from '@/types';
import { advancePaymentDate, monthlyEquivalent } from '@/utils/frequency';
import { toDateString } from '@/utils/dates';

const SELECT = `
  SELECT s.*, c.name AS category_name, c.color AS category_color, a.name AS account_name
  FROM subscriptions s
  JOIN categories c ON c.id = s.category_id
  JOIN accounts a ON a.id = s.account_id
`;

export async function getAllSubscriptions(): Promise<SubscriptionWithDetails[]> {
  const db = await getDb();
  return db.getAllAsync<SubscriptionWithDetails>(
    `${SELECT} ORDER BY s.is_active DESC, s.next_payment_date ASC`,
  );
}

export async function getSubscriptionById(id: number): Promise<SubscriptionWithDetails | null> {
  const db = await getDb();
  return db.getFirstAsync<SubscriptionWithDetails>(`${SELECT} WHERE s.id = ?`, id);
}

export interface SubscriptionInput {
  name: string;
  amount: number;
  category_id: number;
  account_id: number;
  billing_cycle: BillingCycle;
  next_payment_date: string;
  note?: string | null;
  is_active?: boolean;
}

export async function addSubscription(input: SubscriptionInput): Promise<number> {
  const db = await getDb();
  const now = nowIso();
  const result = await db.runAsync(
    `INSERT INTO subscriptions
     (name, amount, category_id, account_id, billing_cycle, next_payment_date, note, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    input.name,
    input.amount,
    input.category_id,
    input.account_id,
    input.billing_cycle,
    input.next_payment_date,
    input.note ?? null,
    input.is_active === false ? 0 : 1,
    now,
    now,
  );
  return result.lastInsertRowId;
}

export async function updateSubscription(id: number, input: SubscriptionInput): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  await db.runAsync(
    `UPDATE subscriptions SET
     name = ?, amount = ?, category_id = ?, account_id = ?, billing_cycle = ?,
     next_payment_date = ?, note = ?, is_active = ?, updated_at = ?
     WHERE id = ?`,
    input.name,
    input.amount,
    input.category_id,
    input.account_id,
    input.billing_cycle,
    input.next_payment_date,
    input.note ?? null,
    input.is_active === false ? 0 : 1,
    now,
    id,
  );
}

export async function deleteSubscription(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM subscriptions WHERE id = ?', id);
}

export async function getTotalMonthlySubscriptionCost(): Promise<number> {
  const subs = await getAllSubscriptions();
  return subs
    .filter((s) => s.is_active === 1)
    .reduce((sum, s) => sum + monthlyEquivalent(s.amount, s.billing_cycle), 0);
}

export async function getNextSubscriptionPayment(): Promise<SubscriptionWithDetails | null> {
  const db = await getDb();
  const today = toDateString(new Date());
  return db.getFirstAsync<SubscriptionWithDetails>(
    `${SELECT} WHERE s.is_active = 1 AND s.next_payment_date >= ?
     ORDER BY s.next_payment_date ASC LIMIT 1`,
    today,
  );
}

export async function recordSubscriptionPayment(id: number): Promise<number> {
  const sub = await getSubscriptionById(id);
  if (!sub) throw new Error('Subscription not found');

  const txId = await addTransaction({
    type: 'expense',
    amount: sub.amount,
    category_id: sub.category_id,
    account_id: sub.account_id,
    date: toDateString(new Date()),
    note: sub.note ?? `Subscription: ${sub.name}`,
  });

  const db = await getDb();
  await db.runAsync(
    'UPDATE subscriptions SET next_payment_date = ?, updated_at = ? WHERE id = ?',
    advancePaymentDate(sub.next_payment_date, sub.billing_cycle),
    nowIso(),
    id,
  );

  return txId;
}
