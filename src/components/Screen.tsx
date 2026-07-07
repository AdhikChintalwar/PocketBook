import { ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppColors } from '@/constants/colors';
import { AppTheme } from '@/constants/theme';
import { TAB_BAR_BASE_HEIGHT } from '@/constants/layout';

interface ScreenProps extends ScrollViewProps {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
}

export function useScreenInsets() {
  const insets = useSafeAreaInsets();
  const bottomPadding = TAB_BAR_BASE_HEIGHT + insets.bottom + AppTheme.spacing.lg;

  return { bottomPadding, topInset: insets.top };
}

export function Screen({ children, scroll = true, padded = true, style, ...props }: ScreenProps) {
  const { bottomPadding } = useScreenInsets();

  if (!scroll) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.fill, padded && styles.padded, style]}>{children}</View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          padded && styles.padded,
          styles.content,
          { paddingBottom: bottomPadding },
          style,
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        {...props}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  fill: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  scroll: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  padded: {
    paddingHorizontal: AppTheme.layout.screenPaddingX,
  },
  content: {
    gap: AppTheme.spacing.lg,
    paddingTop: AppTheme.spacing.sm,
  },
});
