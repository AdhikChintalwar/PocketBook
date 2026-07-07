import { Text, type TextProps, StyleSheet } from 'react-native';

import { AppColors } from '@/constants/colors';
import { AppTheme } from '@/constants/theme';

type AppTextVariant =
  | 'title'
  | 'heading'
  | 'body'
  | 'bodyMedium'
  | 'caption'
  | 'captionMedium'
  | 'label'
  | 'amount'
  | 'amountSmall';

interface AppTextProps extends TextProps {
  variant?: AppTextVariant;
  color?: string;
  muted?: boolean;
}

export function AppText({
  variant = 'body',
  color,
  muted,
  style,
  ...props
}: AppTextProps) {
  return (
    <Text
      style={[
        styles.base,
        styles[variant],
        muted && styles.muted,
        color ? { color } : null,
        style,
      ]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    color: AppColors.text,
  },
  title: AppTheme.typography.title,
  heading: AppTheme.typography.heading,
  body: AppTheme.typography.body,
  bodyMedium: AppTheme.typography.bodyMedium,
  caption: {
    ...AppTheme.typography.caption,
    color: AppColors.textSecondary,
  },
  captionMedium: {
    ...AppTheme.typography.captionMedium,
    color: AppColors.textSecondary,
  },
  label: {
    ...AppTheme.typography.label,
    color: AppColors.textSecondary,
    textTransform: 'uppercase',
  },
  amount: AppTheme.typography.amount,
  amountSmall: AppTheme.typography.amountSmall,
  muted: {
    color: AppColors.textMuted,
  },
});
