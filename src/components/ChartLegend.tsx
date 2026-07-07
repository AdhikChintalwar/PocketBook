import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';

interface LegendItem {
  label: string;
  color: string;
  value?: string;
}

interface ChartLegendProps {
  items: LegendItem[];
}

export function ChartLegend({ items }: ChartLegendProps) {
  return (
    <View style={styles.wrap}>
      {items.map((item) => (
        <View key={item.label} style={styles.row}>
          <View style={[styles.dot, { backgroundColor: item.color }]} />
          <AppText variant="caption" style={styles.label} numberOfLines={1}>
            {item.label}
          </AppText>
          {item.value ? (
            <AppText variant="caption" style={styles.value} numberOfLines={1}>
              {item.value}
            </AppText>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
    marginTop: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    flexShrink: 0,
  },
  label: {
    flex: 1,
    minWidth: 0,
  },
  value: {
    flexShrink: 0,
    fontWeight: '600',
  },
});
