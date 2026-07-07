import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppLockGate } from '@/components/AppLockGate';
import { AppText } from '@/components/AppText';
import { PocketBookLogo } from '@/components/PocketBookLogo';
import { AppColors } from '@/constants/colors';
import { AppTheme } from '@/constants/theme';
import { initDatabase } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const { loadSettings, setDbReady } = useAppStore();

  useEffect(() => {
    async function bootstrap() {
      try {
        await initDatabase();
        await loadSettings();
        setDbReady(true);
      } catch (error) {
        console.error('Database initialization failed:', error);
      } finally {
        setReady(true);
      }
    }
    bootstrap();
  }, [loadSettings, setDbReady]);

  if (!ready) {
    return (
      <View style={styles.loading}>
        <PocketBookLogo variant="icon" size={56} showText={false} />
        <ActivityIndicator size="large" color={AppColors.gold} />
        <AppText variant="caption" style={styles.loadingText}>
          Loading PocketBook...
        </AppText>
        <StatusBar style="dark" />
      </View>
    );
  }

  return (
    <AppLockGate>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: AppColors.background },
          headerTintColor: AppColors.navy,
          headerTitleStyle: { fontWeight: '600', color: AppColors.navy },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: AppColors.background },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="quick-add"
          options={{
            presentation: 'modal',
            headerShown: false,
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="add-transaction"
          options={{ presentation: 'modal', title: 'Add Transaction', headerShown: true }}
        />
        <Stack.Screen name="edit-transaction/[id]" options={{ title: 'Edit Transaction' }} />
        <Stack.Screen name="accounts" options={{ title: 'Accounts' }} />
        <Stack.Screen name="categories" options={{ title: 'Categories' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="recurring" options={{ title: 'Recurring' }} />
        <Stack.Screen name="subscriptions" options={{ title: 'Subscriptions' }} />
        <Stack.Screen name="savings-goals" options={{ title: 'Savings Goals' }} />
        <Stack.Screen name="calendar" options={{ title: 'Spending Calendar' }} />
        <Stack.Screen name="branding-preview" options={{ title: 'Brand Preview' }} />
      </Stack>
    </AppLockGate>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AppColors.background,
    gap: 12,
  },
  loadingText: {
    marginTop: 4,
  },
});
