import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { writeAsStringAsync, readAsStringAsync, cacheDirectory } from 'expo-file-system/legacy';
import * as LocalAuthentication from 'expo-local-authentication';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Switch, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Input } from '@/components/Input';
import { PocketBookLogo } from '@/components/PocketBookLogo';
import { Screen } from '@/components/Screen';
import { ShortcutLinkRow } from '@/components/ShortcutLinkRow';
import { AppColors } from '@/constants/colors';
import { DEFAULT_QUICK_AMOUNTS, parseQuickAmountsInput } from '@/constants/quickAmounts';
import { DEEP_LINKS } from '@/constants/deepLinks';
import { BrandColors } from '@/constants/branding';
import { exportBackupData, importBackupData, validateBackup } from '@/database/backupService';
import { clearAllData } from '@/database/db';
import { getAllTransactions } from '@/database/transactionService';
import { useAppStore } from '@/store/useAppStore';
import { SUPPORTED_CURRENCIES } from '@/utils/currency';
import { transactionsToCsv } from '@/utils/exportCsv';

export default function SettingsScreen() {
  const router = useRouter();
  const {
    currency,
    appLockEnabled,
    favoriteQuickAmounts,
    setCurrency,
    setAppLockEnabled,
    setFavoriteQuickAmounts,
    loadSettings,
  } = useAppStore();
  const [exporting, setExporting] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [quickAmountsText, setQuickAmountsText] = useState('');

  useEffect(() => {
    setQuickAmountsText(favoriteQuickAmounts.join(', '));
  }, [favoriteQuickAmounts]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const transactions = await getAllTransactions();
      const csv = transactionsToCsv(transactions);
      const fileUri = `${cacheDirectory}pocketbook-transactions-${Date.now()}.csv`;
      await writeAsStringAsync(fileUri, csv, { encoding: 'utf8' });

      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        Alert.alert('Export saved', `CSV saved to ${fileUri}`);
        return;
      }
      await Sharing.shareAsync(fileUri, {
        mimeType: 'text/csv',
        dialogTitle: 'Export Transactions',
      });
    } catch {
      Alert.alert('Error', 'Failed to export transactions.');
    } finally {
      setExporting(false);
    }
  };

  const handleFullBackup = async () => {
    setBackingUp(true);
    try {
      const payload = await exportBackupData();
      const json = JSON.stringify(payload, null, 2);
      const fileUri = `${cacheDirectory}pocketbook-backup-${Date.now()}.json`;
      await writeAsStringAsync(fileUri, json, { encoding: 'utf8' });

      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        Alert.alert('Backup saved', `Backup saved to ${fileUri}`);
        return;
      }
      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/json',
        dialogTitle: 'PocketBook Backup',
      });
    } catch {
      Alert.alert('Error', 'Failed to export backup.');
    } finally {
      setBackingUp(false);
    }
  };

  const handleImportBackup = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.[0]?.uri) return;

      setRestoring(true);
      const contents = await readAsStringAsync(result.assets[0].uri, { encoding: 'utf8' });
      const parsed: unknown = JSON.parse(contents);

      if (!validateBackup(parsed)) {
        Alert.alert('Invalid backup', 'The selected file is not a valid PocketBook backup.');
        return;
      }

      Alert.alert(
        'Restore Backup',
        'This will replace all local data with the backup. Continue?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Restore',
            style: 'destructive',
            onPress: async () => {
              try {
                await importBackupData(parsed);
                await loadSettings();
                Alert.alert('Done', 'Backup restored successfully.');
              } catch {
                Alert.alert('Error', 'Failed to restore backup.');
              }
            },
          },
        ],
      );
    } catch {
      Alert.alert('Error', 'Failed to import backup.');
    } finally {
      setRestoring(false);
    }
  };

  const handleClearData = () => {
    Alert.alert(
      'Clear All Data',
      'This will permanently delete all transactions, budgets, and reset accounts and categories. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Everything',
          style: 'destructive',
          onPress: async () => {
            try {
              await clearAllData();
              await loadSettings();
              Alert.alert('Done', 'All local data has been cleared.');
            } catch {
              Alert.alert('Error', 'Failed to clear data.');
            }
          },
        },
      ],
    );
  };

  const handleSaveQuickAmounts = async () => {
    const parsed = parseQuickAmountsInput(quickAmountsText);
    if (!parsed) {
      Alert.alert('Invalid amounts', 'Enter at least one positive number, separated by commas.');
      return;
    }
    await setFavoriteQuickAmounts(parsed);
    Alert.alert('Saved', 'Quick amount presets updated.');
  };

  const handleResetQuickAmounts = async () => {
    const defaults = [...DEFAULT_QUICK_AMOUNTS];
    setQuickAmountsText(defaults.join(', '));
    await setFavoriteQuickAmounts(defaults);
  };

  const handleToggleAppLock = async (enabled: boolean) => {
    if (enabled && Platform.OS !== 'web') {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!compatible || !enrolled) {
        Alert.alert(
          'Biometrics unavailable',
          'Face ID or Touch ID is not available on this device. App lock was not enabled.',
        );
        return;
      }
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Enable app lock',
      });
      if (!result.success) return;
    }
    await setAppLockEnabled(enabled);
  };

  return (
    <Screen>
      <Card style={styles.section}>
        <AppText variant="heading">Currency</AppText>
        <AppText variant="caption" style={styles.sectionDesc}>
          Default display currency for amounts
        </AppText>
        <View style={styles.currencyGrid}>
          {SUPPORTED_CURRENCIES.map((c) => (
            <Pressable
              key={c}
              onPress={() => setCurrency(c)}
              style={[styles.currencyChip, currency === c && styles.currencyActive]}>
              <AppText
                variant="caption"
                color={currency === c ? AppColors.primary : AppColors.textSecondary}
                style={styles.currencyText}>
                {c}
              </AppText>
            </Pressable>
          ))}
        </View>
      </Card>

      <Card style={styles.section}>
        <AppText variant="heading">Favorite Quick Amounts</AppText>
        <AppText variant="caption" style={styles.sectionDesc}>
          Preset buttons shown on Quick Add and amount fields. Enter comma-separated values.
        </AppText>
        <Input
          label="Amount presets"
          placeholder={DEFAULT_QUICK_AMOUNTS.join(', ')}
          value={quickAmountsText}
          onChangeText={setQuickAmountsText}
          keyboardType="decimal-pad"
        />
        <View style={styles.quickAmountActions}>
          <AppButton title="Save Presets" variant="secondary" onPress={handleSaveQuickAmounts} />
          <AppButton title="Reset to Defaults" variant="ghost" onPress={handleResetQuickAmounts} />
        </View>
      </Card>

      <Card style={styles.section}>
        <AppText variant="heading">Privacy</AppText>
        <View style={styles.toggleRow}>
          <View style={styles.toggleText}>
            <AppText variant="body" style={styles.toggleLabel}>
              Enable Face ID / Touch ID app lock
            </AppText>
            <AppText variant="caption">
              Require biometric authentication when opening the app
            </AppText>
          </View>
          <Switch
            value={appLockEnabled}
            onValueChange={handleToggleAppLock}
            trackColor={{ false: AppColors.border, true: AppColors.primaryLight }}
            thumbColor={appLockEnabled ? AppColors.primary : '#f4f4f5'}
          />
        </View>
      </Card>

      <Card style={styles.section}>
        <AppText variant="heading">Data</AppText>
        <AppButton
          title="Export Transactions CSV"
          variant="secondary"
          onPress={handleExport}
          loading={exporting}
          style={styles.btn}
        />
        <AppButton
          title="Export Full Backup"
          variant="secondary"
          onPress={handleFullBackup}
          loading={backingUp}
          style={styles.btn}
        />
        <AppButton
          title="Import Full Backup"
          variant="secondary"
          onPress={handleImportBackup}
          loading={restoring}
          style={styles.btn}
        />
        <AppButton title="Clear All Local Data" variant="danger" onPress={handleClearData} />
      </Card>

      {Platform.OS === 'ios' ? (
        <Card style={styles.section}>
          <AppText variant="heading">iPhone Shortcuts</AppText>
          <AppText variant="caption" style={styles.sectionDesc}>
            Use Back Tap or Shortcuts to open Quick Add instantly:
          </AppText>
          <ShortcutLinkRow label="Quick Add Expense" url={DEEP_LINKS.quickAddExpense} />
          <View style={styles.divider} />
          <ShortcutLinkRow label="Quick Add Income" url={DEEP_LINKS.quickAddIncome} />
          <AppText variant="caption" style={styles.hint}>
            With amount & note:{' '}
            {DEEP_LINKS.quickAddWithParams({ type: 'expense', amount: 12.5, note: 'Coffee' })}
          </AppText>
          <AppText variant="caption" style={styles.hint}>
            Settings → Accessibility → Touch → Back Tap → Double Tap → your shortcut
          </AppText>
        </Card>
      ) : null}

      <Card style={styles.section}>
        <View style={styles.aboutLogoWrap}>
          <PocketBookLogo variant="full" size={56} showText showTagline />
        </View>
        <AppText variant="caption" style={styles.aboutLine}>
          Version 1.0.0
        </AppText>
        <View style={styles.privacyBox}>
          <AppText variant="body" style={styles.privacyText}>
            All data is stored locally on this device.
          </AppText>
        </View>
        <AppButton
          title="View Brand Preview"
          variant="ghost"
          onPress={() => router.push('/branding-preview')}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 16,
    gap: 10,
  },
  sectionDesc: {
    marginBottom: 4,
    lineHeight: 20,
  },
  currencyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  currencyChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: AppColors.background,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  currencyActive: {
    borderColor: AppColors.primary,
    backgroundColor: AppColors.primaryLight,
  },
  currencyText: {
    fontWeight: '600',
  },
  quickAmountActions: {
    gap: 4,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toggleText: {
    flex: 1,
    gap: 4,
  },
  toggleLabel: {
    fontWeight: '600',
  },
  btn: {
    marginBottom: 4,
  },
  divider: {
    height: 1,
    backgroundColor: AppColors.border,
  },
  hint: {
    lineHeight: 18,
    marginTop: 4,
  },
  aboutLine: {
    lineHeight: 20,
  },
  privacyBox: {
    marginTop: 8,
    padding: 12,
    backgroundColor: BrandColors.cream,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BrandColors.goldLight,
  },
  privacyText: {
    color: BrandColors.navy,
    fontWeight: '500',
  },
  aboutLogoWrap: {
    alignItems: 'center',
    paddingVertical: 8,
  },
});
