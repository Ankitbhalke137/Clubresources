/**
 * @fileoverview Theme palette and memoized StyleSheet hooks bound to the system color scheme.
 */

import { useMemo } from 'react';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Palette, type AppColors } from '@/constants/theme';

/**
 * Returns the {@link AppColors} palette matching the device's light/dark setting.
 *
 * @returns Active light or dark theme color tokens.
 */
export function useAppColors(): AppColors {
  const scheme = useColorScheme();
  return Palette[scheme === 'dark' ? 'dark' : 'light'];
}

/**
 * Memoized style factory hook bound to the current theme palette.
 *
 * @example
 * ```ts
 * const makeStyles = (c: AppColors) => StyleSheet.create({ box: { backgroundColor: c.surface } });
 * const styles = useStyles(makeStyles);
 * ```
 *
 * @typeParam T - StyleSheet object shape returned by `factory`.
 * @param factory - Pure function mapping {@link AppColors} to a `StyleSheet`.
 * @returns Memoized styles recomputed only when the color palette changes.
 */
export function useStyles<T>(factory: (colors: AppColors) => T): T {
  const colors = useAppColors();
  // The factory's output depends only on `colors`; inline factory identity changes
  // across renders are intentional and deliberately excluded from deps.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => factory(colors), [colors]);
}
