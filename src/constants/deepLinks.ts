export const APP_SCHEME = 'pennypilot';

export const DEEP_LINKS = {
  quickAddExpense: `${APP_SCHEME}://quick-add?type=expense`,
  quickAddIncome: `${APP_SCHEME}://quick-add?type=income`,
  quickAddExpenseWithAmount: (amount: number) =>
    `${APP_SCHEME}://quick-add?type=expense&amount=${amount}`,
  quickAddWithParams: (params: {
    type?: 'expense' | 'income';
    amount?: number;
    note?: string;
  }) => {
    const search = new URLSearchParams();
    search.set('type', params.type ?? 'expense');
    if (params.amount !== undefined) search.set('amount', String(params.amount));
    if (params.note) search.set('note', params.note);
    return `${APP_SCHEME}://quick-add?${search.toString()}`;
  },
} as const;

export function paramString(value: string | string[] | undefined): string {
  if (value === undefined) return '';
  return Array.isArray(value) ? (value[0] ?? '') : value;
}

export function parseTransactionType(value: string | string[] | undefined): 'expense' | 'income' {
  const raw = paramString(value).toLowerCase();
  return raw === 'income' ? 'income' : 'expense';
}
