import { getDb, nowIso } from '@/database/db';
import type { Category, TransactionType } from '@/types';

export async function getAllCategories(): Promise<Category[]> {
  const db = await getDb();
  return db.getAllAsync<Category>('SELECT * FROM categories ORDER BY name ASC');
}

export async function getCategoriesByType(type: TransactionType): Promise<Category[]> {
  const db = await getDb();
  return db.getAllAsync<Category>(
    'SELECT * FROM categories WHERE type = ? ORDER BY name ASC',
    type,
  );
}

export async function getCategoryById(id: number): Promise<Category | null> {
  const db = await getDb();
  return db.getFirstAsync<Category>('SELECT * FROM categories WHERE id = ?', id);
}

export async function addCategory(
  name: string,
  type: TransactionType,
  icon: string | null,
  color: string | null,
): Promise<number> {
  const db = await getDb();
  const now = nowIso();
  const result = await db.runAsync(
    `INSERT INTO categories (name, type, icon, color, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    name,
    type,
    icon,
    color,
    now,
    now,
  );
  return result.lastInsertRowId;
}

export async function updateCategory(
  id: number,
  name: string,
  icon: string | null,
  color: string | null,
): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  await db.runAsync(
    'UPDATE categories SET name = ?, icon = ?, color = ?, updated_at = ? WHERE id = ?',
    name,
    icon,
    color,
    now,
    id,
  );
}

export async function deleteCategory(id: number): Promise<void> {
  const db = await getDb();
  const count = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM transactions WHERE category_id = ?',
    id,
  );
  if ((count?.count ?? 0) > 0) {
    throw new Error('Cannot delete category with existing transactions');
  }
  await db.runAsync('DELETE FROM categories WHERE id = ?', id);
}

export async function getTransactionCountForCategory(categoryId: number): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM transactions WHERE category_id = ?',
    categoryId,
  );
  return row?.count ?? 0;
}
