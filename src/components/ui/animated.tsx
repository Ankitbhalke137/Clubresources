/**
 * @fileoverview Reusable GSAP-powered UI animation primitives.
 *
 * On Web (`Platform.OS === 'web'`), these components render standard React Native Web
 * `<View>` / `<Pressable>` elements directly so GSAP (`gsap`) receives the exact
 * underlying DOM node without wrapper indirection. On iOS and Android, they render
 * `react-native-reanimated` nodes driven on the native UI thread.
 */

import {
  Platform,
  Pressable,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';
import {
  useGsapCounter,
  useGsapEntrance,
  useGsapFloat,
  useGsapPress,
  useGsapPulse,
  useGsapRotate,
} from '@/hooks/use-gsap';
import { GSAP_DURATION } from '@/lib/gsap';

const IS_WEB = Platform.OS === 'web';
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Maximum stagger index applied to list items so long lists never accumulate
 * excessive entrance delays past ~440ms.
 */
const MAX_STAGGER_INDEX = 8;

/**
 * Props for {@link GsapReveal}.
 */
export interface GsapRevealProps {
  /** Child elements to reveal. */
  children: React.ReactNode;
  /** Optional list index used to compute an automatic stagger delay. */
  index?: number;
  /** Per-item stagger step in seconds. Defaults to `0.055`. */
  staggerStep?: number;
  /** Base delay in seconds before stagger is added. Defaults to `0`. */
  delay?: number;
  /** Initial vertical offset in pixels. Defaults to `18`. */
  y?: number;
  /** Initial horizontal offset in pixels. Defaults to `0`. */
  x?: number;
  /** Initial scale before settling to `1`. Defaults to `0.97`. */
  scale?: number;
  /** Animation duration in seconds. Defaults to {@link GSAP_DURATION.enter}. */
  duration?: number;
  /** When `false`, skips the entrance animation. Defaults to `true`. */
  enabled?: boolean;
  /** Additional container styles. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Declarative entrance container that fades, slides, and scales its children in
 * using GSAP on Web and Reanimated UI-thread timings on iOS & Android.
 *
 * @param props - Entrance timing, stagger, and style configuration.
 * @returns An animated view wrapping `children`.
 */
export function GsapReveal({
  children,
  index = 0,
  staggerStep = 0.055,
  delay = 0,
  y = 18,
  x = 0,
  scale = 0.97,
  duration = GSAP_DURATION.enter,
  enabled = true,
  style,
}: GsapRevealProps) {
  const clampedIndex = Math.min(Math.max(index, 0), MAX_STAGGER_INDEX);
  const totalDelay = delay + clampedIndex * staggerStep;

  const { ref, animatedStyle } = useGsapEntrance({
    y,
    x,
    scale,
    duration,
    delay: totalDelay,
    enabled,
  });

  if (IS_WEB) {
    return (
      <View ref={ref} style={style}>
        {children}
      </View>
    );
  }

  return <Animated.View style={[animatedStyle, style]}>{children}</Animated.View>;
}

/**
 * Props for {@link GsapPressable}.
 *
 * @remarks
 * `style` intentionally accepts a static `StyleProp<ViewStyle>` (not a callback
 * function) because `Animated.createAnimatedComponent(Pressable)` flattens style
 * arrays internally and discards function-form `style` callbacks on native.
 * Pressed opacity and scale feedback are handled automatically by {@link useGsapPress}.
 */
export interface GsapPressableProps extends Omit<PressableProps, 'style'> {
  /** Content rendered inside the pressable surface. */
  children: React.ReactNode;
  /** Scale applied on press-in. Defaults to `0.975`. */
  pressedScale?: number;
  /** Opacity applied on press-in. Defaults to `0.9`. */
  pressedOpacity?: number;
  /** Scale applied on Web hover. Defaults to `1.012`. */
  hoverScale?: number;
  /** Static style or style array applied to the pressable surface. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Tactile pressable surface powered by GSAP on Web (hover + press) and
 * Reanimated springs on native mobile devices.
 *
 * @param props - Standard `PressableProps` plus scale tuning options.
 * @returns An animated `Pressable` component.
 */
export function GsapPressable({
  children,
  pressedScale = 0.975,
  pressedOpacity = 0.9,
  hoverScale = 1.012,
  disabled,
  onPressIn,
  onPressOut,
  style,
  ...rest
}: GsapPressableProps) {
  const { ref, animatedStyle, handlers } = useGsapPress({
    pressedScale,
    pressedOpacity,
    hoverScale,
    disabled: Boolean(disabled),
  });

  const resolvedHandlers = {
    onPressIn: (event: Parameters<NonNullable<PressableProps['onPressIn']>>[0]) => {
      handlers.onPressIn();
      onPressIn?.(event);
    },
    onPressOut: (event: Parameters<NonNullable<PressableProps['onPressOut']>>[0]) => {
      handlers.onPressOut();
      onPressOut?.(event);
    },
  };

  if (IS_WEB) {
    return (
      <Pressable
        ref={ref}
        disabled={disabled}
        {...resolvedHandlers}
        {...(handlers.onHoverIn
          ? {
              onHoverIn: handlers.onHoverIn,
              onHoverOut: handlers.onHoverOut,
            }
          : {})}
        style={style}
        {...rest}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <AnimatedPressable
      disabled={disabled}
      {...resolvedHandlers}
      style={[animatedStyle, style]}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
}

/**
 * Props for {@link GsapCounterText}.
 */
export interface GsapCounterTextProps extends Omit<TextProps, 'children'> {
  /** Numeric target value animated smoothly via GSAP core. */
  value: number;
  /** Optional animation duration in seconds. */
  duration?: number;
  /** Optional delay before counting starts, in seconds. */
  delay?: number;
  /** Optional text style. */
  style?: StyleProp<TextStyle>;
}

/**
 * Numeric `<Text>` component that rolls smoothly between values using GSAP core.
 *
 * @param props - Target value, timing, and standard text styling.
 * @returns A `<Text>` displaying the animated integer.
 */
export function GsapCounterText({
  value,
  duration = GSAP_DURATION.counter,
  delay = 0,
  style,
  ...rest
}: GsapCounterTextProps) {
  const animatedValue = useGsapCounter(value, { duration, delay });

  return (
    <Text style={style} {...rest}>
      {animatedValue}
    </Text>
  );
}

/**
 * Props for {@link GsapFloatingOrb}.
 */
export interface GsapFloatingOrbProps {
  /** Vertical drift amplitude in pixels. Defaults to `10`. */
  distanceY?: number;
  /** Horizontal drift amplitude in pixels. Defaults to `6`. */
  distanceX?: number;
  /** Half-cycle duration in seconds. Defaults to {@link GSAP_DURATION.float}. */
  duration?: number;
  /** Initial phase offset delay in seconds. Defaults to `0`. */
  delay?: number;
  /** Positioning, dimensions, and translucent fill style. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Ambient decorative orb used inside hero gradient banners for subtle depth and motion.
 *
 * @param props - Drift amplitude, phase offset, and orb geometry styles.
 * @returns A non-interactive animated view.
 */
export function GsapFloatingOrb({
  distanceY = 10,
  distanceX = 6,
  duration = GSAP_DURATION.float,
  delay = 0,
  style,
}: GsapFloatingOrbProps) {
  const { ref, animatedStyle } = useGsapFloat({
    distanceY,
    distanceX,
    duration,
    delay,
  });

  if (IS_WEB) {
    return <View pointerEvents="none" ref={ref} style={style} />;
  }

  return <Animated.View pointerEvents="none" style={[animatedStyle, style]} />;
}

/**
 * Props for {@link GsapPulseDot}.
 */
export interface GsapPulseDotProps {
  /** Dot fill color. */
  color: string;
  /** Dot diameter in pixels. Defaults to `6`. */
  size?: number;
  /** Whether the breathing pulse animation is enabled. Defaults to `true`. */
  pulse?: boolean;
  /** Additional dot styles. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Small status indicator dot with a gentle breathing pulse for active/pending states.
 *
 * @param props - Color, size, and pulse toggle.
 * @returns An animated circular status dot.
 */
export function GsapPulseDot({
  color,
  size = 6,
  pulse = true,
  style,
}: GsapPulseDotProps) {
  const { ref, animatedStyle } = useGsapPulse({
    minOpacity: 0.4,
    maxOpacity: 1,
    maxScale: 1.25,
    duration: 0.9,
    enabled: pulse,
  });

  const dotStyle: ViewStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: color,
  };

  if (IS_WEB) {
    return <View ref={ref} style={[dotStyle, style]} />;
  }

  return <Animated.View style={[dotStyle, animatedStyle, style]} />;
}

/**
 * Props for {@link GsapRotate}.
 */
export interface GsapRotateProps {
  /** Child icon or element to rotate. */
  children: React.ReactNode;
  /** When `true`, rotates to `toDeg`; otherwise settles at `0deg`. */
  active: boolean;
  /** Target rotation angle in degrees. Defaults to `180`. */
  toDeg?: number;
  /** Additional wrapper styles. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Rotates an icon or indicator smoothly between `0deg` and `toDeg`.
 *
 * @param props - Active toggle, target angle, and child element.
 * @returns An animated rotation wrapper.
 */
export function GsapRotate({ children, active, toDeg = 180, style }: GsapRotateProps) {
  const { ref, animatedStyle } = useGsapRotate(active, { toDeg });

  if (IS_WEB) {
    return (
      <View ref={ref} style={style}>
        {children}
      </View>
    );
  }

  return <Animated.View style={[animatedStyle, style]}>{children}</Animated.View>;
}
