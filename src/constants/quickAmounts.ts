export const DEFAULT_QUICK_AMOUNTS = [5, 10, 15, 20, 25, 50, 100] as const;

export const QUICK_AMOUNTS_SETTING_KEY = 'favoriteQuickAmounts';

export function parseQuickAmountsJson(raw: string | null): number[] {
  if (!raw) return [...DEFAULT_QUICK_AMOUNTS];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...DEFAULT_QUICK_AMOUNTS];
    const amounts = parsed
      .map((v) => (typeof v === 'number' ? v : parseFloat(String(v))))
      .filter((v) => !isNaN(v) && v > 0);
    return amounts.length > 0 ? amounts : [...DEFAULT_QUICK_AMOUNTS];
  } catch {
    return [...DEFAULT_QUICK_AMOUNTS];
  }
}

export function serializeQuickAmounts(amounts: number[]): string {
  return JSON.stringify(amounts);
}

export function parseQuickAmountsInput(text: string): number[] | null {
  const parts = text
    .split(',')
    .map((p) => parseFloat(p.trim()))
    .filter((v) => !isNaN(v) && v > 0);
  return parts.length > 0 ? parts : null;
}
