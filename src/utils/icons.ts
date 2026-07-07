import {
  Banknote,
  BookOpen,
  Briefcase,
  Car,
  CreditCard,
  Film,
  Gift,
  HeartPulse,
  HelpCircle,
  Home,
  Landmark,
  PiggyBank,
  Plane,
  Receipt,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  UtensilsCrossed,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';

const ICON_MAP: Record<string, LucideIcon> = {
  UtensilsCrossed,
  ShoppingCart,
  Home,
  ShoppingBag,
  Plane,
  Zap,
  Smartphone,
  HeartPulse,
  BookOpen,
  Film,
  Car,
  HelpCircle,
  Briefcase,
  Gift,
  RotateCcw,
  Banknote,
  Wallet,
  Landmark,
  CreditCard,
  PiggyBank,
  Receipt,
};

export function getCategoryIcon(iconName: string | null | undefined): LucideIcon {
  if (!iconName) return HelpCircle;
  return ICON_MAP[iconName] ?? HelpCircle;
}

export const DEFAULT_EXPENSE_CATEGORIES = [
  { name: 'Food', icon: 'UtensilsCrossed', color: '#F97316' },
  { name: 'Groceries', icon: 'ShoppingCart', color: '#22C55E' },
  { name: 'Rent', icon: 'Home', color: '#6366F1' },
  { name: 'Shopping', icon: 'ShoppingBag', color: '#EC4899' },
  { name: 'Travel', icon: 'Plane', color: '#0EA5E9' },
  { name: 'Bills', icon: 'Zap', color: '#EAB308' },
  { name: 'Subscriptions', icon: 'Smartphone', color: '#8B5CF6' },
  { name: 'Healthcare', icon: 'HeartPulse', color: '#EF4444' },
  { name: 'Education', icon: 'BookOpen', color: '#14B8A6' },
  { name: 'Entertainment', icon: 'Film', color: '#F43F5E' },
  { name: 'Transport', icon: 'Car', color: '#64748B' },
  { name: 'Other', icon: 'HelpCircle', color: '#9CA3AF' },
] as const;

export const DEFAULT_INCOME_CATEGORIES = [
  { name: 'Salary', icon: 'Briefcase', color: '#10B981' },
  { name: 'Freelance', icon: 'Banknote', color: '#2563EB' },
  { name: 'Gift', icon: 'Gift', color: '#EC4899' },
  { name: 'Refund', icon: 'RotateCcw', color: '#F59E0B' },
  { name: 'Other Income', icon: 'HelpCircle', color: '#9CA3AF' },
] as const;

export const DEFAULT_ACCOUNTS = [
  { name: 'Cash', type: 'cash', icon: 'Wallet' },
  { name: 'Bank', type: 'bank', icon: 'Landmark' },
  { name: 'Credit Card', type: 'credit', icon: 'CreditCard' },
  { name: 'Savings', type: 'savings', icon: 'PiggyBank' },
] as const;
