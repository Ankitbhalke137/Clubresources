/**
 * @fileoverview Animated skeleton placeholder component for loading states.
 *
 * Uses {@link useGsapPulse} so shimmer/pulse animations run via GSAP on Web
 * and on the native UI thread via Reanimated on iOS and Android.
 */

import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { Platform } from 'react-native';
import { useGsapPulse } from '@/hooks/use-gsap';
import { useStyles } from '@/hooks/use-app-colors';
import { Radius, type AppColors } from '@/constants/theme';

const IS_WEB = Platform.OS === 'web';

/**
 * Props for {@link Skeleton}.
 */
export interface SkeletonProps {
  /** Width of the placeholder block (pixels or percentage). Defaults to `'100%'`. */
  width?: DimensionValue;
  /** Height of the placeholder block. Defaults to `16`. */
  height?: DimensionValue;
  /** Corner radius override. Defaults to `Radius.md` (`14`). */
  radius?: number;
  /** Additional style overrides. */
  style?: StyleProp<ViewStyle>;
  /** Disable the pulse animation (e.g. on static preview surfaces). */
  static?: boolean;
}

/**
 * A softly pulsing placeholder block displayed while asynchronous data loads.
 *
 * @param props - Dimensions, radius, and animation toggle.
 * @returns An animated placeholder surface.
 */
export function Skeleton({
  width = '100%',
  height = 16,
  radius = Radius.md,
  style,
  static: isStatic = false,
}: SkeletonProps) {
  const styles = useStyles(makeStyles);
  const { ref, animatedStyle } = useGsapPulse({
    minOpacity: 0.48,
    maxOpacity: 0.96,
    duration: 0.85,
    enabled: !isStatic,
  });

  const baseStyle = [styles.skeleton, { width, height, borderRadius: radius }, style];

  if (IS_WEB) {
    return <View ref={ref} style={baseStyle} />;
  }

  return <Animated.View style={[baseStyle, animatedStyle]} />;
}

const makeStyles = (c: AppColors) =>
  StyleSheet.create({
    skeleton: {
      backgroundColor: c.skeleton,
      overflow: 'hidden',
    },
  });
