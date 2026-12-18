/**
 * @fileoverview Cross-platform GSAP animation hooks with native Reanimated fallbacks.
 *
 * Each hook in this module delivers a unified API across Expo targets:
 * - **Web (`Platform.OS === 'web'`)**: Drives real DOM element transforms and opacity
 *   through `gsap` (`gsap.fromTo`, `gsap.to`, and `gsap.context` for deterministic cleanup).
 * - **iOS & Android**: Mirrors the exact same timing, easing, and stagger curves using
 *   `react-native-reanimated` on the native UI thread for tear-free 60/120 FPS motion.
 * - **Numeric tweens (`useGsapCounter`)**: Powered directly by GSAP core on every platform.
 */

import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, type View } from 'react-native';
import {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  GSAP_DURATION,
  GSAP_EASE,
  getWebElement,
  gsap,
  isWebReducedMotion,
  toMs,
  tweenNumericValue,
} from '@/lib/gsap';

const IS_WEB = Platform.OS === 'web';

/**
 * Configuration options for {@link useGsapEntrance}.
 */
export interface GsapEntranceOptions {
  /** Initial vertical offset in pixels before settling to `0`. Defaults to `18`. */
  y?: number;
  /** Initial horizontal offset in pixels before settling to `0`. Defaults to `0`. */
  x?: number;
  /** Initial scale before settling to `1`. Defaults to `0.97`. */
  scale?: number;
  /** Animation duration in seconds. Defaults to {@link GSAP_DURATION.enter}. */
  duration?: number;
  /** Delay before starting in seconds. Defaults to `0`. */
  delay?: number;
  /** GSAP easing string used on Web. Defaults to {@link GSAP_EASE.enter}. */
  ease?: string;
  /** Set `false` to pause/skip the entrance until ready. Defaults to `true`. */
  enabled?: boolean;
}

/**
 * Animates a view into position with fade, slide, and subtle scale on mount.
 *
 * @param options - Optional offset, timing, and stagger configuration.
 * @returns `{ ref, animatedStyle }` to attach to a `<Animated.View>` (or Web `<View>`).
 */
export function useGsapEntrance(options: GsapEntranceOptions = {}) {
  const {
    y = 18,
    x = 0,
    scale = 0.97,
    duration = GSAP_DURATION.enter,
    delay = 0,
    ease = GSAP_EASE.enter,
    enabled = true,
  } = options;

  const ref = useRef<ComponentRef<typeof View> | null>(null);
  const reducedMotion = useReducedMotion();

  // Native Reanimated shared values start at the resting state on Web so CSS/GSAP
  // owns the initial frame without fighting inline Reanimated styles.
  const opacity = useSharedValue(IS_WEB || !enabled ? 1 : 0);
  const translateY = useSharedValue(IS_WEB || !enabled ? 0 : y);
  const translateX = useSharedValue(IS_WEB || !enabled ? 0 : x);
  const scaleValue = useSharedValue(IS_WEB || !enabled ? 1 : scale);

  useEffect(() => {
    if (!enabled) return;

    const shouldSkip = IS_WEB ? isWebReducedMotion() : reducedMotion;
    if (shouldSkip) {
      opacity.value = 1;
      translateY.value = 0;
      translateX.value = 0;
      scaleValue.value = 1;
      return;
    }

    if (IS_WEB) {
      const el = getWebElement(ref.current);
      if (!el) return;

      // `gsap.context` scopes all tweens to this node and reverts inline styles on unmount.
      const ctx = gsap.context(() => {
        gsap.fromTo(
          el,
          { opacity: 0, y, x, scale },
          {
            opacity: 1,
            y: 0,
            x: 0,
            scale: 1,
            duration,
            delay,
            ease,
            // Clear transform after settling so nested fixed/sticky or overflow layouts stay crisp.
            clearProps: 'transform',
          }
        );
      }, el);

      return () => ctx.revert();
    }

    const durationMs = toMs(duration);
    const delayMs = toMs(delay);
    const timingConfig = {
      duration: durationMs,
      easing: Easing.out(Easing.cubic),
    };

    opacity.value = withDelay(delayMs, withTiming(1, timingConfig));
    translateY.value = withDelay(delayMs, withTiming(0, timingConfig));
    translateX.value = withDelay(delayMs, withTiming(0, timingConfig));
    scaleValue.value = withDelay(delayMs, withTiming(1, timingConfig));

    return () => {
      cancelAnimation(opacity);
      cancelAnimation(translateY);
      cancelAnimation(translateX);
      cancelAnimation(scaleValue);
    };
  }, [delay, duration, ease, enabled, opacity, reducedMotion, scale, scaleValue, translateX, translateY, x, y]);

  const animatedStyle = useAnimatedStyle(() => {
    if (IS_WEB) {
      return {};
    }
    return {
      opacity: opacity.value,
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { scale: scaleValue.value },
      ],
    };
  });

  return { ref, animatedStyle };
}

/**
 * Configuration options for {@link useGsapPulse}.
 */
export interface GsapPulseOptions {
  /** Minimum opacity during pulse trough. Defaults to `0.5`. */
  minOpacity?: number;
  /** Maximum opacity at pulse peak. Defaults to `1`. */
  maxOpacity?: number;
  /** Peak scale factor. Defaults to `1`. */
  maxScale?: number;
  /** Half-cycle duration in seconds. Defaults to {@link GSAP_DURATION.pulse}. */
  duration?: number;
  /** Whether the pulse loop is active. Defaults to `true`. */
  enabled?: boolean;
}

/**
 * Runs a smooth infinite yoyo pulse (used for skeletons, live indicators, and attention badges).
 *
 * @param options - Opacity, scale, and cycle timing options.
 * @returns `{ ref, animatedStyle }` for the pulsing view.
 */
export function useGsapPulse(options: GsapPulseOptions = {}) {
  const {
    minOpacity = 0.5,
    maxOpacity = 1,
    maxScale = 1,
    duration = GSAP_DURATION.pulse,
    enabled = true,
  } = options;

  const ref = useRef<ComponentRef<typeof View> | null>(null);
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(maxOpacity);
  const scale = useSharedValue(1);

  useEffect(() => {
    const shouldSkip = !enabled || (IS_WEB ? isWebReducedMotion() : reducedMotion);
    if (shouldSkip) {
      opacity.value = maxOpacity;
      scale.value = 1;
      return;
    }

    if (IS_WEB) {
      const el = getWebElement(ref.current);
      if (!el) return;

      const ctx = gsap.context(() => {
        gsap.fromTo(
          el,
          { opacity: maxOpacity, scale: 1 },
          {
            opacity: minOpacity,
            scale: maxScale,
            duration,
            ease: GSAP_EASE.smooth,
            repeat: -1,
            yoyo: true,
          }
        );
      }, el);

      return () => ctx.revert();
    }

    const durationMs = toMs(duration);
    const timing = { duration: durationMs, easing: Easing.inOut(Easing.sin) };
    opacity.value = withRepeat(
      withSequence(withTiming(minOpacity, timing), withTiming(maxOpacity, timing)),
      -1,
      false
    );
    if (maxScale !== 1) {
      scale.value = withRepeat(
        withSequence(withTiming(maxScale, timing), withTiming(1, timing)),
        -1,
        false
      );
    }

    return () => {
      cancelAnimation(opacity);
      cancelAnimation(scale);
    };
  }, [duration, enabled, maxOpacity, maxScale, minOpacity, opacity, reducedMotion, scale]);

  const animatedStyle = useAnimatedStyle(() => {
    if (IS_WEB) {
      return {};
    }
    return {
      opacity: opacity.value,
      transform: [{ scale: scale.value }],
    };
  });

  return { ref, animatedStyle };
}

/**
 * Configuration options for {@link useGsapFloat}.
 */
export interface GsapFloatOptions {
  /** Vertical drift distance in pixels. Defaults to `10`. */
  distanceY?: number;
  /** Horizontal drift distance in pixels. Defaults to `6`. */
  distanceX?: number;
  /** Half-cycle duration in seconds. Defaults to {@link GSAP_DURATION.float}. */
  duration?: number;
  /** Initial delay in seconds to offset multiple orbs. Defaults to `0`. */
  delay?: number;
}

/**
 * Gently floats an ambient decorative element (such as hero gradient orbs) in an infinite loop.
 *
 * @param options - Drift amplitude and cycle timing.
 * @returns `{ ref, animatedStyle }` to bind to the decorative view.
 */
export function useGsapFloat(options: GsapFloatOptions = {}) {
  const {
    distanceY = 10,
    distanceX = 6,
    duration = GSAP_DURATION.float,
    delay = 0,
  } = options;

  const ref = useRef<ComponentRef<typeof View> | null>(null);
  const reducedMotion = useReducedMotion();
  const translateY = useSharedValue(0);
  const translateX = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    const shouldSkip = IS_WEB ? isWebReducedMotion() : reducedMotion;
    if (shouldSkip) return;

    if (IS_WEB) {
      const el = getWebElement(ref.current);
      if (!el) return;

      const ctx = gsap.context(() => {
        gsap.to(el, {
          y: distanceY,
          x: distanceX,
          scale: 1.05,
          duration,
          delay,
          ease: GSAP_EASE.smooth,
          repeat: -1,
          yoyo: true,
        });
      }, el);

      return () => ctx.revert();
    }

    const durationMs = toMs(duration);
    const delayMs = toMs(delay);
    const timing = { duration: durationMs, easing: Easing.inOut(Easing.sin) };

    translateY.value = withDelay(
      delayMs,
      withRepeat(withSequence(withTiming(distanceY, timing), withTiming(0, timing)), -1, false)
    );
    translateX.value = withDelay(
      delayMs,
      withRepeat(withSequence(withTiming(distanceX, timing), withTiming(0, timing)), -1, false)
    );
    scale.value = withDelay(
      delayMs,
      withRepeat(withSequence(withTiming(1.05, timing), withTiming(1, timing)), -1, false)
    );

    return () => {
      cancelAnimation(translateY);
      cancelAnimation(translateX);
      cancelAnimation(scale);
    };
  }, [delay, distanceX, distanceY, duration, reducedMotion, scale, translateX, translateY]);

  const animatedStyle = useAnimatedStyle(() => {
    if (IS_WEB) {
      return {};
    }
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { scale: scale.value },
      ],
    };
  });

  return { ref, animatedStyle };
}

/**
 * Configuration options for {@link useGsapPress}.
 */
export interface GsapPressOptions {
  /** Scale applied while pressed. Defaults to `0.975`. */
  pressedScale?: number;
  /** Opacity applied while pressed. Defaults to `0.9`. */
  pressedOpacity?: number;
  /** Scale applied while hovered on Web. Defaults to `1.012`. */
  hoverScale?: number;
  /** Disables press/hover feedback when `true`. Defaults to `false`. */
  disabled?: boolean;
}

/**
 * Provides tactile press-in/out and Web hover micro-interactions driven by GSAP (Web)
 * and Reanimated springs (iOS/Android).
 *
 * @param options - Press/hover scale, opacity, and disabled flag.
 * @returns Ref, animated style, and event handlers to spread onto a `<Pressable>`.
 */
export function useGsapPress(options: GsapPressOptions = {}) {
  const {
    pressedScale = 0.975,
    pressedOpacity = 0.9,
    hoverScale = 1.012,
    disabled = false,
  } = options;

  const ref = useRef<ComponentRef<typeof View> | null>(null);
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const animateState = (
    targetScale: number,
    targetOpacity: number,
    duration: number = GSAP_DURATION.press
  ) => {
    if (disabled) return;
    const shouldSkip = IS_WEB ? isWebReducedMotion() : reducedMotion;
    if (shouldSkip) return;

    if (IS_WEB) {
      const el = getWebElement(ref.current);
      if (el) {
        gsap.to(el, {
          scale: targetScale,
          opacity: targetOpacity,
          duration,
          ease: GSAP_EASE.press,
          overwrite: 'auto',
        });
      }
      return;
    }

    scale.value = withSpring(targetScale, {
      damping: 18,
      stiffness: 320,
      mass: 0.7,
    });
    opacity.value = withTiming(targetOpacity, {
      duration: toMs(duration),
      easing: Easing.out(Easing.quad),
    });
  };

  const animatedStyle = useAnimatedStyle(() => {
    if (IS_WEB) {
      return {};
    }
    return {
      opacity: opacity.value,
      transform: [{ scale: scale.value }],
    };
  });

  return {
    ref,
    animatedStyle,
    handlers: {
      onPressIn: () => animateState(pressedScale, pressedOpacity),
      onPressOut: () => animateState(1, 1, GSAP_DURATION.fast),
      ...(IS_WEB
        ? {
            onHoverIn: () => animateState(hoverScale, 1, GSAP_DURATION.fast),
            onHoverOut: () => animateState(1, 1, GSAP_DURATION.fast),
          }
        : {}),
    },
  };
}

/**
 * Animates a numeric value smoothly from its previous value to `targetValue` using
 * GSAP core on all platforms (Web, iOS, and Android).
 *
 * @param targetValue - Target integer or decimal value to count toward.
 * @param options - Optional duration and delay in seconds.
 * @returns The current rounded display value during the GSAP tween.
 */
export function useGsapCounter(
  targetValue: number,
  options: { duration?: number; delay?: number } = {}
): number {
  const { duration = GSAP_DURATION.counter, delay = 0 } = options;
  const reducedMotion = useReducedMotion();
  const safeTarget = Number.isFinite(targetValue) ? targetValue : 0;
  const shouldSkip = IS_WEB ? isWebReducedMotion() : Boolean(reducedMotion);
  const [display, setDisplay] = useState(safeTarget);
  const previousRef = useRef(0);

  useEffect(() => {
    if (shouldSkip) {
      previousRef.current = safeTarget;
      return;
    }

    const from = previousRef.current;
    previousRef.current = safeTarget;

    if (from === safeTarget) {
      return;
    }

    // GSAP's ticker invokes `onUpdate` asynchronously per frame, avoiding synchronous setState.
    const tween = tweenNumericValue({
      from,
      to: safeTarget,
      duration,
      delay,
      onUpdate: (val) => setDisplay(Math.round(val)),
      onComplete: () => setDisplay(safeTarget),
    });

    return () => {
      tween.kill();
    };
  }, [delay, duration, safeTarget, shouldSkip]);

  return shouldSkip ? safeTarget : display;
}

/**
 * Animates a binary rotation state (such as an accordion or dropdown chevron)
 * between `0deg` and `180deg`.
 *
 * @param expanded - Current expanded state.
 * @param options - Optional rotation degrees (`toDeg`) and duration in seconds.
 * @returns `{ ref, animatedStyle }` to apply to the rotating icon wrapper.
 */
export function useGsapRotate(
  expanded: boolean,
  options: { toDeg?: number; duration?: number } = {}
) {
  const { toDeg = 180, duration = GSAP_DURATION.fast } = options;
  const ref = useRef<ComponentRef<typeof View> | null>(null);
  const reducedMotion = useReducedMotion();
  const rotation = useSharedValue(expanded ? toDeg : 0);

  useEffect(() => {
    const targetDeg = expanded ? toDeg : 0;
    const shouldSkip = IS_WEB ? isWebReducedMotion() : reducedMotion;

    if (IS_WEB) {
      const el = getWebElement(ref.current);
      if (!el) return;

      if (shouldSkip) {
        gsap.set(el, { rotation: targetDeg });
        return;
      }

      gsap.to(el, {
        rotation: targetDeg,
        duration,
        ease: GSAP_EASE.spring,
        overwrite: 'auto',
      });
      return;
    }

    if (shouldSkip) {
      rotation.value = targetDeg;
      return;
    }

    rotation.value = withSpring(targetDeg, {
      damping: 16,
      stiffness: 260,
    });
  }, [duration, expanded, reducedMotion, rotation, toDeg]);

  const animatedStyle = useAnimatedStyle(() => {
    if (IS_WEB) {
      return {};
    }
    return {
      transform: [{ rotate: `${rotation.value}deg` }],
    };
  });

  return { ref, animatedStyle };
}
