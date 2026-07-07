import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { AppText } from '@/components/AppText';
import { APP_NAME, APP_TAGLINE, BrandColors } from '@/constants/branding';

export type PocketBookLogoVariant = 'full' | 'icon' | 'horizontal';

export interface PocketBookLogoProps {
  size?: number;
  showText?: boolean;
  showTagline?: boolean;
  variant?: PocketBookLogoVariant;
  /** Light text for dark backgrounds */
  onDark?: boolean;
  style?: ViewStyle;
}

const CURRENCY_SYMBOLS = [
  { symbol: '$', angle: -90 },
  { symbol: '€', angle: -18 },
  { symbol: '£', angle: 54 },
  { symbol: '₹', angle: 126 },
  { symbol: '¥', angle: 198 },
] as const;

interface PocketBookIconProps {
  size: number;
}

export function PocketBookIcon({ size }: PocketBookIconProps) {
  const orbitRadius = 38;
  const center = 50;

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Circle
        cx={center}
        cy={center}
        r={orbitRadius + 4}
        stroke={BrandColors.gold}
        strokeWidth={0.8}
        strokeOpacity={0.25}
        fill="none"
      />

      {CURRENCY_SYMBOLS.map(({ symbol, angle }) => {
        const rad = (angle * Math.PI) / 180;
        const x = center + orbitRadius * Math.cos(rad);
        const y = center + orbitRadius * Math.sin(rad);
        return (
          <SvgText
            key={symbol}
            x={x}
            y={y + 3}
            fill={BrandColors.gold}
            fontSize={9}
            fontWeight="600"
            textAnchor="middle"
            opacity={0.85}>
            {symbol}
          </SvgText>
        );
      })}

      <Rect x={31} y={29} width={38} height={50} rx={5} fill={BrandColors.navy} opacity={0.12} />
      <Rect
        x={29}
        y={27}
        width={38}
        height={50}
        rx={5}
        fill={BrandColors.cream}
        stroke={BrandColors.navy}
        strokeWidth={1.5}
      />
      <Rect x={29} y={27} width={7} height={50} rx={5} fill={BrandColors.navy} />
      <Line x1={36} y1={27} x2={36} y2={77} stroke={BrandColors.navyLight} strokeWidth={0.5} opacity={0.5} />
      <Rect x={37} y={34} width={28} height={3} rx={1} fill={BrandColors.gold} opacity={0.9} />
      <Rect x={42} y={52} width={5} height={14} rx={1} fill={BrandColors.gold} opacity={0.75} />
      <Rect x={50} y={46} width={5} height={20} rx={1} fill={BrandColors.gold} />
      <Rect x={58} y={55} width={5} height={11} rx={1} fill={BrandColors.gold} opacity={0.65} />
      <Path
        d="M41 62 L48 54 L55 58 L62 48"
        stroke={BrandColors.navy}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        opacity={0.7}
      />
      <Line x1={40} y1={68} x2={62} y2={68} stroke={BrandColors.navy} strokeWidth={0.6} opacity={0.15} />
      <Line x1={40} y1={72} x2={58} y2={72} stroke={BrandColors.navy} strokeWidth={0.6} opacity={0.12} />
    </Svg>
  );
}

function Wordmark({ onDark, compact }: { onDark?: boolean; compact?: boolean }) {
  return (
    <View style={styles.wordmarkRow}>
      <AppText
        style={[
          styles.wordmarkBase,
          compact && styles.wordmarkCompact,
          onDark ? styles.wordmarkPocketOnDark : styles.wordmarkPocket,
        ]}>
        Pocket
      </AppText>
      <AppText style={[styles.wordmarkBase, compact && styles.wordmarkCompact, styles.wordmarkBook]}>
        Book
      </AppText>
    </View>
  );
}

export function PocketBookLogo({
  size = 48,
  showText = true,
  showTagline = false,
  variant = 'horizontal',
  onDark = false,
  style,
}: PocketBookLogoProps) {
  const iconSize = variant === 'full' ? size : Math.round(size * 0.92);
  const showWordmark = showText && variant !== 'icon';
  const showTag = showTagline && variant === 'full';

  if (variant === 'icon') {
    return (
      <View style={[styles.iconOnly, style]}>
        <PocketBookIcon size={size} />
      </View>
    );
  }

  if (variant === 'full') {
    return (
      <View style={[styles.full, style]}>
        <PocketBookIcon size={iconSize} />
        {showWordmark ? <Wordmark onDark={onDark} /> : null}
        {showTag ? (
          <AppText
            variant="caption"
            style={[styles.tagline, onDark && styles.taglineOnDark]}
            color={onDark ? BrandColors.cream : BrandColors.charcoal}>
            {APP_TAGLINE}
          </AppText>
        ) : null}
      </View>
    );
  }

  return (
    <View style={[styles.horizontal, style]}>
      <PocketBookIcon size={iconSize} />
      {showWordmark ? <Wordmark onDark={onDark} compact /> : null}
    </View>
  );
}

export { APP_NAME, APP_TAGLINE };

const styles = StyleSheet.create({
  iconOnly: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  full: {
    alignItems: 'center',
    gap: 10,
  },
  horizontal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  wordmarkBase: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  wordmarkCompact: {
    fontSize: 22,
    letterSpacing: -0.3,
  },
  wordmarkPocket: {
    color: BrandColors.navy,
  },
  wordmarkPocketOnDark: {
    color: BrandColors.cream,
  },
  wordmarkBook: {
    color: BrandColors.gold,
  },
  tagline: {
    textAlign: 'center',
    maxWidth: 260,
    lineHeight: 20,
    opacity: 0.85,
  },
  taglineOnDark: {
    opacity: 0.9,
  },
});
