import {
  addMonths,
  endOfMonth,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  subMonths,
} from 'date-fns';

export function toDateString(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function toMonthKey(date: Date): string {
  return format(date, 'yyyy-MM');
}

export function parseDateString(dateStr: string): Date {
  return parseISO(dateStr);
}

export function formatDisplayDate(dateStr: string): string {
  return format(parseISO(dateStr), 'MMM d, yyyy');
}

export function formatGroupDate(dateStr: string): string {
  const date = parseISO(dateStr);
  const today = new Date();
  if (format(date, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd')) {
    return 'Today';
  }
  return format(date, 'EEEE, MMM d');
}

export function formatMonthYear(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return format(new Date(year, month - 1, 1), 'MMMM yyyy');
}

export function formatShortMonth(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return format(new Date(year, month - 1, 1), 'MMM');
}

export function getMonthRange(monthKey: string): { start: string; end: string } {
  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year, month - 1, 1);
  return {
    start: toDateString(startOfMonth(date)),
    end: toDateString(endOfMonth(date)),
  };
}

export function getCurrentMonthKey(): string {
  return toMonthKey(new Date());
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year, month - 1, 1);
  return toMonthKey(delta >= 0 ? addMonths(date, delta) : subMonths(date, Math.abs(delta)));
}

export function isCurrentMonth(monthKey: string): boolean {
  const [year, month] = monthKey.split('-').map(Number);
  return isSameMonth(new Date(year, month - 1, 1), new Date());
}

export function getDaysInMonth(monthKey: string): number {
  const [year, month] = monthKey.split('-').map(Number);
  return endOfMonth(new Date(year, month - 1, 1)).getDate();
}
