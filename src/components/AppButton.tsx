import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Pressable, StyleSheet, type ViewStyle } from 'react-native';

import { AppText } from '@/components/AppText';
import { AppColors } from '@/constants/colors';
import { AppTheme, Shadows } from '@/constants/theme';

type AppButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'gold';

interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: AppButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  compact?: boolean;
}

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  compact = false,
}: AppButtonProps) {
  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  const spinnerColor =
    variant === 'secondary' || variant === 'ghost' || variant === 'gold'
      ? AppColors.navy
      : '#fff';

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        styles[variant],
        variant === 'primary' && Shadows.soft,
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={spinnerColor} />
      ) : (
        <AppText style={[styles.text, styles[`text_${variant}`]]}>{title}</AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: AppTheme.radius.md,
    paddingVertical: 15,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: {
    paddingVertical: 11,
    paddingHorizontal: 16,
  },
  primary: {
    backgroundColor: AppColors.navy,
  },
  secondary: {
    backgroundColor: AppColors.cream,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  gold: {
    backgroundColor: AppColors.gold,
  },
  danger: {
    backgroundColor: AppColors.danger,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
  text: {
    fontSize: 16,
    fontWeight: '600',
  },
  text_primary: { color: '#FFFFFF' },
  text_secondary: { color: AppColors.navy },
  text_gold: { color: AppColors.deepNavy },
  text_danger: { color: '#FFFFFF' },
  text_ghost: { color: AppColors.navy },
});
