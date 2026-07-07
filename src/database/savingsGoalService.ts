import { getDb, nowIso } from '@/database/db';
import type { SavingsGoal } from '@/types';

export async function getAllSavingsGoals(): Promise<SavingsGoal[]> {
  const db = await getDb();
  return db.getAllAsync<SavingsGoal>(
    'SELECT * FROM savings_goals ORDER BY created_at DESC',
  );
}

export async function getSavingsGoalById(id: number): Promise<SavingsGoal | null> {
  const db = await getDb();
  return db.getFirstAsync<SavingsGoal>('SELECT * FROM savings_goals WHERE id = ?', id);
}

export interface SavingsGoalInput {
  name: string;
  target_amount: number;
  current_amount?: number;
  target_date?: string | null;
  note?: string | null;
}

export async function addSavingsGoal(input: SavingsGoalInput): Promise<number> {
  const db = await getDb();
  const now = nowIso();
  const result = await db.runAsync(
    `INSERT INTO savings_goals (name, target_amount, current_amount, target_date, note, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    input.name,
    input.target_amount,
    input.current_amount ?? 0,
    input.target_date ?? null,
    input.note ?? null,
    now,
    now,
  );
  return result.lastInsertRowId;
}

export async function updateSavingsGoal(id: number, input: SavingsGoalInput): Promise<void> {
  const db = await getDb();
  const existing = await getSavingsGoalById(id);
  if (!existing) throw new Error('Goal not found');
  const now = nowIso();
  await db.runAsync(
    `UPDATE savings_goals SET name = ?, target_amount = ?, current_amount = ?, target_date = ?, note = ?, updated_at = ?
     WHERE id = ?`,
    input.name,
    input.target_amount,
    input.current_amount ?? existing.current_amount,
    input.target_date ?? null,
    input.note ?? null,
    now,
    id,
  );
}

export async function deleteSavingsGoal(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM savings_goals WHERE id = ?', id);
}

export async function addContribution(id: number, amount: number): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  await db.runAsync(
    'UPDATE savings_goals SET current_amount = current_amount + ?, updated_at = ? WHERE id = ?',
    amount,
    now,
    id,
  );
}

export async function getSavingsSummary(): Promise<{
  totalSaved: number;
  totalTarget: number;
  goalCount: number;
}> {
  const goals = await getAllSavingsGoals();
  return {
    totalSaved: goals.reduce((s, g) => s + g.current_amount, 0),
    totalTarget: goals.reduce((s, g) => s + g.target_amount, 0),
    goalCount: goals.length,
  };
}
