const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
  JPY: '¥',
  CAD: 'CA$',
  AUD: 'A$',
};

export function getCurrencySymbol(currency: string): string {
  return CURRENCY_SYMBOLS[currency] ?? currency;
}

export function formatCurrency(
  amount: number,
  currency = 'USD',
  options?: { showSign?: boolean; compact?: boolean },
): string {
  const symbol = getCurrencySymbol(currency);
  const absAmount = Math.abs(amount);
  const formatted = absAmount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  if (options?.showSign && amount !== 0) {
    const sign = amount > 0 ? '+' : '-';
    return `${sign}${symbol}${formatted}`;
  }

  if (amount < 0) {
    return `-${symbol}${formatted}`;
  }

  return `${symbol}${formatted}`;
}

export const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CAD', 'AUD'] as const;
