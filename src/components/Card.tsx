import { StyleSheet, View, type ViewProps } from 'react-native';

import { AppColors } from '@/constants/colors';
import { AppTheme, Shadows } from '@/constants/theme';

interface CardProps extends ViewProps {
  padded?: boolean;
  elevated?: boolean;
}

export function Card({ children, style, padded = true, elevated = true, ...props }: CardProps) {
  return (
    <View
      style={[
        styles.card,
        elevated && Shadows.card,
        padded && styles.padded,
        style,
      ]}
      {...props}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: AppColors.card,
    borderRadius: AppTheme.radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(229, 231, 235, 0.8)',
  },
  padded: {
    padding: AppTheme.spacing.lg,
  },
});
