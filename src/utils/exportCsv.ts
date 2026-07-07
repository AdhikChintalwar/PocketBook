import type { TransactionWithDetails } from '@/types';

function escapeCsvField(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function transactionsToCsv(transactions: TransactionWithDetails[]): string {
  const headers = ['id', 'type', 'amount', 'category', 'account', 'date', 'note', 'created_at'];
  const rows = transactions.map((t) =>
    [
      t.id,
      t.type,
      t.amount,
      t.category_name,
      t.account_name,
      t.date,
      t.note ?? '',
      t.created_at,
    ]
      .map(escapeCsvField)
      .join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}
