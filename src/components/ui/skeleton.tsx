import { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useStyles } from '@/hooks/use-app-colors';
import type { AppColors } from '@/constants/theme';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: DimensionValue;
  style?: StyleProp<ViewStyle>;
  /** Disable the pulse animation (e.g. on screens where it distracts). */
  static?: boolean;
}

/** A softly pulsing placeholder block used while data loads. */
export function Skeleton({ width = '100%', height = 16, style, static: isStatic = false }: SkeletonProps) {
  const styles = useStyles(makeStyles);
  const [opacity] = useState(() => new Animated.Value(0.55));

  useEffect(() => {
    if (isStatic) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.55,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isStatic, opacity]);

  return <Animated.View style={[styles.skeleton, { width, height, opacity }, style]} />;
}

const makeStyles = (c: AppColors) =>
  StyleSheet.create({
    skeleton: {
      backgroundColor: c.skeleton,
      borderRadius: 8,
      overflow: 'hidden',
    },
  });
