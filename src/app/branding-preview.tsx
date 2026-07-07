import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { PocketBookLogo } from '@/components/PocketBookLogo';
import { Screen } from '@/components/Screen';
import { APP_NAME, APP_TAGLINE, BrandColors } from '@/constants/branding';
import { AppColors } from '@/constants/colors';

const PALETTE = [
  { name: 'Navy', color: BrandColors.navy },
  { name: 'Gold', color: BrandColors.gold },
  { name: 'Cream', color: BrandColors.cream },
  { name: 'Charcoal', color: BrandColors.charcoal },
] as const;

export default function BrandingPreviewScreen() {
  return (
    <Screen>
      <AppText variant="title">Brand Preview</AppText>
      <AppText variant="caption">{APP_NAME} · {APP_TAGLINE}</AppText>

      <Card style={styles.section}>
        <AppText variant="heading">Full Logo</AppText>
        <View style={[styles.previewBlock, styles.lightBg]}>
          <PocketBookLogo variant="full" size={72} showText showTagline />
        </View>
      </Card>

      <Card style={styles.section}>
        <AppText variant="heading">Horizontal Logo</AppText>
        <View style={[styles.previewBlock, styles.lightBg]}>
          <PocketBookLogo variant="horizontal" size={52} showText />
        </View>
      </Card>

      <Card style={styles.section}>
        <AppText variant="heading">Icon Only</AppText>
        <View style={[styles.previewBlock, styles.lightBg]}>
          <PocketBookLogo variant="icon" size={80} showText={false} />
        </View>
      </Card>

      <Card style={styles.section}>
        <AppText variant="heading">Light Background</AppText>
        <View style={[styles.previewBlock, styles.lightBg]}>
          <PocketBookLogo variant="full" size={64} showText showTagline />
        </View>
      </Card>

      <Card style={styles.section}>
        <AppText variant="heading">Dark Background</AppText>
        <View style={[styles.previewBlock, styles.darkBg]}>
          <PocketBookLogo variant="full" size={64} showText showTagline onDark />
        </View>
      </Card>

      <Card style={styles.section}>
        <AppText variant="heading">Color Palette</AppText>
        <View style={styles.swatches}>
          {PALETTE.map((item) => (
            <View key={item.name} style={styles.swatchItem}>
              <View style={[styles.swatch, { backgroundColor: item.color }]} />
              <AppText variant="caption">{item.name}</AppText>
              <AppText variant="caption" color={AppColors.textMuted}>
                {item.color}
              </AppText>
            </View>
          ))}
        </View>
      </Card>

      <Card style={styles.section}>
        <AppText variant="heading">App Icon Mock</AppText>
        <View style={styles.iconMockRow}>
          <View style={styles.iconMock}>
            <PocketBookLogo variant="icon" size={56} showText={false} />
          </View>
          <View style={styles.iconMockDark}>
            <PocketBookLogo variant="icon" size={56} showText={false} />
          </View>
        </View>
        <AppText variant="caption" style={styles.mockHint}>
          Rounded icon blocks at 1024→128 scale reference
        </AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  previewBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    paddingHorizontal: 16,
    borderRadius: 16,
  },
  lightBg: {
    backgroundColor: BrandColors.cream,
  },
  darkBg: {
    backgroundColor: BrandColors.navy,
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  swatchItem: {
    alignItems: 'center',
    gap: 4,
    minWidth: 72,
  },
  swatch: {
    width: 56,
    height: 56,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  iconMockRow: {
    flexDirection: 'row',
    gap: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  iconMock: {
    width: 96,
    height: 96,
    borderRadius: 22,
    backgroundColor: BrandColors.cream,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: BrandColors.goldLight,
  },
  iconMockDark: {
    width: 96,
    height: 96,
    borderRadius: 22,
    backgroundColor: BrandColors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: BrandColors.navyLight,
  },
  mockHint: {
    textAlign: 'center',
    marginTop: 4,
  },
});
