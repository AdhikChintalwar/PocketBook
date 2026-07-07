import type { SQLiteDatabase } from 'expo-sqlite';

async function columnExists(db: SQLiteDatabase, table: string, column: string): Promise<boolean> {
  const columns = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
  return columns.some((c) => c.name === column);
}

export async function runMigrations(db: SQLiteDatabase): Promise<void> {
  if (!(await columnExists(db, 'transactions', 'receipt_image_uri'))) {
    await db.execAsync('ALTER TABLE transactions ADD COLUMN receipt_image_uri TEXT');
  }
}
