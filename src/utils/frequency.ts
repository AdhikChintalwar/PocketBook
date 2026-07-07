import { addDays, addMonths, addWeeks, addYears, format, parseISO } from 'date-fns';

import type { BillingCycle, RecurringFrequency } from '@/types';

export function advanceDueDate(dateStr: string, frequency: RecurringFrequency): string {
  const date = parseISO(dateStr);
  switch (frequency) {
    case 'daily':
      return format(addDays(date, 1), 'yyyy-MM-dd');
    case 'weekly':
      return format(addWeeks(date, 1), 'yyyy-MM-dd');
    case 'monthly':
      return format(addMonths(date, 1), 'yyyy-MM-dd');
    case 'yearly':
      return format(addYears(date, 1), 'yyyy-MM-dd');
    default:
      return dateStr;
  }
}

export function advancePaymentDate(dateStr: string, cycle: BillingCycle): string {
  const map: Record<BillingCycle, RecurringFrequency> = {
    weekly: 'weekly',
    monthly: 'monthly',
    yearly: 'yearly',
  };
  return advanceDueDate(dateStr, map[cycle]);
}

export function monthlyEquivalent(amount: number, cycle: BillingCycle): number {
  switch (cycle) {
    case 'weekly':
      return (amount * 52) / 12;
    case 'monthly':
      return amount;
    case 'yearly':
      return amount / 12;
    default:
      return amount;
  }
}

export const RECURRING_FREQUENCIES: RecurringFrequency[] = [
  'daily',
  'weekly',
  'monthly',
  'yearly',
];

export const BILLING_CYCLES: BillingCycle[] = ['weekly', 'monthly', 'yearly'];
