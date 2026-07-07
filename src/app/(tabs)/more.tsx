import { useRouter } from 'expo-router';
import {
  Calendar,
  ChevronRight,
  FolderOpen,
  PiggyBank,
  RefreshCw,
  Repeat,
  Settings,
  Smartphone,
  Wallet,
} from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Screen } from '@/components/Screen';
import { AppColors } from '@/constants/colors';
import { AppTheme } from '@/constants/theme';

const MENU_ITEMS = [
  {
    title: 'Accounts',
    subtitle: 'Manage accounts and balances',
    icon: Wallet,
    route: '/accounts' as const,
    color: AppColors.navy,
  },
  {
    title: 'Categories',
    subtitle: 'Income and expense categories',
    icon: FolderOpen,
    route: '/categories' as const,
    color: '#8B5CF6',
  },
  {
    title: 'Recurring Expenses',
    subtitle: 'Scheduled income and expenses',
    icon: RefreshCw,
    route: '/recurring' as const,
    color: '#F59E0B',
  },
  {
    title: 'Subscriptions',
    subtitle: 'Track recurring subscriptions',
    icon: Repeat,
    route: '/subscriptions' as const,
    color: '#EC4899',
  },
  {
    title: 'Savings Goals',
    subtitle: 'Save toward your targets',
    icon: PiggyBank,
    route: '/savings-goals' as const,
    color: '#10B981',
  },
  {
    title: 'Spending Calendar',
    subtitle: 'Daily spending at a glance',
    icon: Calendar,
    route: '/calendar' as const,
    color: '#6366F1',
  },
  {
    title: 'Settings',
    subtitle: 'Currency, backup, privacy, shortcuts',
    icon: Settings,
    route: '/settings' as const,
    color: AppColors.textSecondary,
  },
];

export default function MoreScreen() {
  const router = useRouter();

  return (
    <Screen>
      <ScreenHeader title="More" subtitle="Accounts, tools, and app settings" />

      <View style={styles.menu}>
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Pressable key={item.route} onPress={() => router.push(item.route)}>
              <Card style={styles.menuItem}>
                <View style={[styles.iconWrap, { backgroundColor: `${item.color}18` }]}>
                  <Icon size={22} color={item.color} />
                </View>
                <View style={styles.menuText}>
                  <AppText variant="body" style={styles.menuTitle}>
                    {item.title}
                  </AppText>
                  <AppText variant="caption">{item.subtitle}</AppText>
                </View>
                <ChevronRight size={20} color={AppColors.textMuted} />
              </Card>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={() => router.push('/quick-add?type=expense')}
        style={styles.quickLink}>
        <Smartphone size={16} color={AppColors.gold} />
        <AppText variant="captionMedium" color={AppColors.gold} style={styles.quickLinkText}>
          Open Quick Add
        </AppText>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: 8,
  },
  subtitle: {
    marginBottom: 24,
    marginTop: 4,
  },
  menu: {
    gap: 12,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuText: {
    flex: 1,
    gap: 2,
  },
  menuTitle: {
    fontWeight: '600',
  },
  quickLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
    paddingVertical: 12,
  },
  quickLinkText: {
    fontWeight: '600',
  },
});
