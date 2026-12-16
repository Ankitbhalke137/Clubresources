import { useMemo } from 'react';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Palette, type AppColors } from '@/constants/theme';

/**
 * Returns the color palette matching the device's light/dark setting.
 */
export function useAppColors(): AppColors {
  const scheme = useColorScheme();
  return Palette[scheme === 'dark' ? 'dark' : 'light'];
}

/**
 * Memoized style factory bound to the current theme.
 *
 * Define a module-level `makeStyles = (c: AppColors) => StyleSheet.create({...})`
 * and call `const styles = useStyles(makeStyles)` inside each component that
 * needs it (including child components in the same file).
 */
export function useStyles<T>(factory: (colors: AppColors) => T): T {
  const colors = useAppColors();
  // The factory's output depends only on `colors`; the factory identity
  // changing on every render is intentional and ignored here.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => factory(colors), [colors]);
}
