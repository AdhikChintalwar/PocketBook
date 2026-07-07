import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { AppColors } from '@/constants/colors';
import { AppTheme } from '@/constants/theme';
import { getCategoryIcon } from '@/utils/icons';

interface CategoryPillProps {
  name: string;
  icon?: string | null;
  color?: string | null;
  selected?: boolean;
  onPress?: () => void;
}

export function CategoryPill({ name, icon, color, selected }: CategoryPillProps) {
  const Icon = getCategoryIcon(icon);
  const pillColor = color ?? AppColors.navy;

  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: selected ? pillColor : `${pillColor}12`,
          borderColor: selected ? pillColor : `${pillColor}30`,
        },
        selected && styles.selected,
      ]}>
      <View style={[styles.iconBubble, { backgroundColor: selected ? 'rgba(255,255,255,0.2)' : `${pillColor}18` }]}>
        <Icon size={14} color={selected ? '#FFFFFF' : pillColor} />
      </View>
      <AppText style={[styles.text, selected && styles.textSelected]}>{name}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: AppTheme.radius.full,
    borderWidth: 1,
  },
  selected: {
    shadowColor: AppColors.navy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 2,
  },
  iconBubble: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 13,
    fontWeight: '600',
    color: AppColors.text,
  },
  textSelected: {
    color: '#FFFFFF',
  },
});
