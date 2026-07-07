import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Copy } from 'lucide-react-native';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { AppColors } from '@/constants/colors';

interface ShortcutLinkRowProps {
  label: string;
  url: string;
}

export function ShortcutLinkRow({ label, url }: ShortcutLinkRowProps) {
  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(url);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Copied', `${label} link copied to clipboard.`);
    } catch {
      Alert.alert('Error', 'Could not copy link.');
    }
  };

  return (
    <View style={styles.row}>
      <View style={styles.textCol}>
        <AppText variant="body" style={styles.label}>
          {label}
        </AppText>
        <AppText variant="caption" style={styles.url} selectable numberOfLines={2}>
          {url}
        </AppText>
      </View>
      <Pressable onPress={handleCopy} style={styles.copyBtn} hitSlop={8}>
        <Copy size={18} color={AppColors.primary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  label: {
    fontWeight: '600',
  },
  url: {
    fontFamily: 'Menlo',
    fontSize: 11,
    lineHeight: 16,
  },
  copyBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: AppColors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
