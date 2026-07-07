import * as LocalAuthentication from 'expo-local-authentication';
import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { PocketBookLogo } from '@/components/PocketBookLogo';
import { AppText } from '@/components/AppText';
import { BrandColors } from '@/constants/branding';
import { AppColors } from '@/constants/colors';
import { getSetting } from '@/database/db';

interface AppLockGateProps {
  children: React.ReactNode;
}

export function AppLockGate({ children }: AppLockGateProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [checking, setChecking] = useState(true);
  const [lockEnabled, setLockEnabled] = useState(false);

  const authenticate = useCallback(async () => {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (!compatible || !enrolled) {
      setUnlocked(true);
      return;
    }
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock PocketBook',
      cancelLabel: 'Cancel',
      fallbackLabel: 'Use Passcode',
    });
    setUnlocked(result.success);
  }, []);

  useEffect(() => {
    async function init() {
      if (Platform.OS === 'web') {
        setUnlocked(true);
        setChecking(false);
        return;
      }
      const enabled = (await getSetting('appLockEnabled')) === 'true';
      setLockEnabled(enabled);
      if (!enabled) {
        setUnlocked(true);
        setChecking(false);
        return;
      }
      await authenticate();
      setChecking(false);
    }
    init();
  }, [authenticate]);

  if (checking) {
    return (
      <View style={styles.center}>
        <PocketBookLogo variant="icon" size={48} showText={false} />
        <AppText variant="caption">Checking security...</AppText>
      </View>
    );
  }

  if (lockEnabled && !unlocked) {
    return (
      <View style={styles.center}>
        <PocketBookLogo variant="full" size={52} showText showTagline />
        <AppText variant="heading" style={styles.lockTitle}>
          Locked
        </AppText>
        <AppText variant="caption" style={styles.lockDesc}>
          Authenticate to continue
        </AppText>
        <Pressable onPress={authenticate} style={styles.retryBtn}>
          <AppText style={styles.retryText}>Unlock with Face ID / Touch ID</AppText>
        </Pressable>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AppColors.background,
    padding: 32,
    gap: 12,
  },
  lockTitle: {
    textAlign: 'center',
  },
  lockDesc: {
    textAlign: 'center',
    marginBottom: 8,
  },
  retryBtn: {
    marginTop: 8,
    backgroundColor: BrandColors.navy,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
  },
  retryText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});
