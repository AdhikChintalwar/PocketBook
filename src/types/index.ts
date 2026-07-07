export type TransactionType = 'income' | 'expense';
export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type BillingCycle = 'weekly' | 'monthly' | 'yearly';

export interface Account {
  id: number;
  name: string;
  type: string;
  opening_balance: number;
  current_balance: number;
  currency: string;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: number;
  name: string;
  type: TransactionType;
  icon: string | null;
  color: string | null;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: number;
  type: TransactionType;
  amount: number;
  category_id: number;
  account_id: number;
  date: string;
  note: string | null;
  receipt_image_uri: string | null;
  created_at: string;
  updated_at: string;
}

export interface TransactionWithDetails extends Transaction {
  category_name: string;
  category_icon: string | null;
  category_color: string | null;
  account_name: string;
}

export interface Budget {
  id: number;
  category_id: number | null;
  month: string;
  amount: number;
  created_at: string;
  updated_at: string;
}

export interface BudgetWithCategory extends Budget {
  category_name: string | null;
  category_color: string | null;
  spent: number;
}

export interface RecurringTransaction {
  id: number;
  type: TransactionType;
  amount: number;
  category_id: number;
  account_id: number;
  note: string | null;
  frequency: RecurringFrequency;
  next_due_date: string;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface RecurringWithDetails extends RecurringTransaction {
  category_name: string;
  category_color: string | null;
  account_name: string;
}

export interface Subscription {
  id: number;
  name: string;
  amount: number;
  category_id: number;
  account_id: number;
  billing_cycle: BillingCycle;
  next_payment_date: string;
  note: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface SubscriptionWithDetails extends Subscription {
  category_name: string;
  category_color: string | null;
  account_name: string;
}

export interface SavingsGoal {
  id: number;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface MonthlySummary {
  income: number;
  expenses: number;
  net: number;
}

export interface CategorySpending {
  category_id: number;
  category_name: string;
  category_icon: string | null;
  category_color: string | null;
  amount: number;
}

export interface MonthExpense {
  month: string;
  label: string;
  amount: number;
}

export interface SmartInsight {
  id: string;
  title: string;
  description: string;
  tone: 'positive' | 'negative' | 'neutral';
}

export interface AppSettings {
  currency: string;
  appLockEnabled?: boolean;
  favoriteQuickAmounts?: number[];
}

export interface TransactionFilters {
  query?: string;
  type?: 'all' | TransactionType;
  dateFrom?: string;
  dateTo?: string;
  categoryId?: number | null;
  accountId?: number | null;
  amountMin?: number | null;
  amountMax?: number | null;
}

export interface TransactionFormData {
  type: TransactionType;
  amount: string;
  category_id: number | null;
  account_id: number | null;
  date: string;
  note: string;
  receipt_image_uri?: string | null;
}

export interface BackupPayload {
  version: number;
  exported_at: string;
  settings: { key: string; value: string }[];
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  recurring_transactions: RecurringTransaction[];
  subscriptions: Subscription[];
  savings_goals: SavingsGoal[];
}
