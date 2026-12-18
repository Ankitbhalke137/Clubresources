/**
 * @fileoverview Cross-platform GSAP animation core, easing tokens, and Web/Native bridge utilities.
 *
 * GSAP (`gsap`) natively excels at manipulating DOM elements and CSS transforms on the
 * Web (`Platform.OS === 'web'`), while its core tweening engine can also animate plain
 * JavaScript objects (such as numeric counters) on iOS and Android via Hermes/JSC.
 *
 * This module centralizes:
 * - Standardized GSAP easing curves and timing presets so motion feels cohesive across screens.
 * - Safe DOM target resolution for React Native Web refs (`getWebElement`).
 * - Pure-JS GSAP object tweening (`tweenValue`) that works identically on Web, iOS, and Android.
 * - Reduced-motion detection helpers (`isWebReducedMotion`) for accessibility compliance.
 */

import { Platform } from 'react-native';
import { gsap } from 'gsap';

/**
 * Shared GSAP easing curve presets used throughout the application.
 *
 * @remarks
 * These curves balance snappy mobile responsiveness with subtle deceleration:
 * - `enter`: Decelerated entrance curve for cards, headers, and modals.
 * - `exit`: Accelerated departure curve for collapsing menus and overlays.
 * - `spring`: Slight overshoot (`back.out`) for tactile chips, badges, and FABs.
 * - `smooth`: Symmetric sine curve for infinite ambient loops (pulses, floating orbs).
 * - `counter`: Exponential deceleration (`expo.out`) for numeric KPI roll-ups.
 */
export const GSAP_EASE = {
  enter: 'power3.out',
  exit: 'power2.in',
  spring: 'back.out(1.45)',
  smooth: 'sine.inOut',
  counter: 'expo.out',
  press: 'power2.out',
} as const;

/**
 * Standard animation durations in seconds (GSAP native unit).
 *
 * @remarks
 * Use `toMs()` when passing these durations into `react-native-reanimated` APIs,
 * which expect milliseconds instead of seconds.
 */
export const GSAP_DURATION = {
  /** Micro-interactions like button press-in / press-out (140ms). */
  press: 0.14,
  /** Fast transitions like chevron rotation or chip toggles (220ms). */
  fast: 0.22,
  /** Standard card and section entrance duration (420ms). */
  enter: 0.42,
  /** Hero / dashboard primary reveal duration (540ms). */
  hero: 0.54,
  /** Numeric stat roll-up duration (750ms). */
  counter: 0.75,
  /** Skeleton shimmer / pulse half-cycle (850ms). */
  pulse: 0.85,
  /** Ambient decorative float half-cycle (3.6s). */
  float: 3.6,
} as const;

/**
 * Converts a GSAP duration in seconds to milliseconds for Reanimated native fallbacks.
 *
 * @param seconds - Duration in seconds.
 * @returns Duration rounded to the nearest millisecond.
 */
export function toMs(seconds: number): number {
  return Math.round(seconds * 1000);
}

/**
 * Checks whether the browser reports `prefers-reduced-motion: reduce` on Web.
 *
 * @returns `true` if running on Web with reduced-motion enabled; otherwise `false`.
 */
export function isWebReducedMotion(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.matchMedia) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Safely extracts an `HTMLElement` from a React / React Native Web component ref.
 *
 * @remarks
 * On React Native Web (`>=0.19`), `<View ref={ref}>` typically forwards directly to
 * the underlying `HTMLDivElement`, though older or wrapped components may expose
 * `_nativeTag` or `getNode()`. This helper guards against non-Web platforms and SSR.
 *
 * @param target - React ref value (may be null, an HTMLElement, or a RN component instance).
 * @returns The underlying `HTMLElement` on Web, or `null` on native / unmounted refs.
 */
export function getWebElement(target: unknown): HTMLElement | null {
  if (Platform.OS !== 'web' || !target || typeof HTMLElement === 'undefined') {
    return null;
  }

  if (target instanceof HTMLElement) {
    return target;
  }

  // Some wrapped RNW views expose a `getNode()` or `_internalFiberInstanceHandleDEV` bridge.
  const maybeRecord = target as { getNode?: () => unknown };
  if (typeof maybeRecord.getNode === 'function') {
    const node = maybeRecord.getNode();
    if (node instanceof HTMLElement) {
      return node;
    }
  }

  return null;
}

/**
 * Options for {@link tweenNumericValue}, which drives pure-JS GSAP number transitions.
 */
export interface TweenNumericOptions {
  /** Starting numeric value. */
  from: number;
  /** Target numeric value. */
  to: number;
  /** Animation duration in seconds. Defaults to {@link GSAP_DURATION.counter}. */
  duration?: number;
  /** Delay before starting in seconds. Defaults to `0`. */
  delay?: number;
  /** GSAP easing string. Defaults to {@link GSAP_EASE.counter}. */
  ease?: string;
  /** Callback invoked on every GSAP tick with the interpolated value. */
  onUpdate: (value: number) => void;
  /** Optional callback invoked when the tween completes. */
  onComplete?: () => void;
}

/**
 * Runs a pure-JavaScript GSAP tween over a numeric proxy object.
 *
 * @remarks
 * Because this targets a plain `{ value }` object rather than a DOM node, it works
 * identically across Web, iOS, and Android without touching browser globals.
 *
 * @param options - Numeric tween configuration and frame callback.
 * @returns The active GSAP `Tween` instance so callers can `.kill()` it on unmount.
 */
export function tweenNumericValue({
  from,
  to,
  duration = GSAP_DURATION.counter,
  delay = 0,
  ease = GSAP_EASE.counter,
  onUpdate,
  onComplete,
}: TweenNumericOptions): gsap.core.Tween {
  const proxy = { value: from };
  return gsap.to(proxy, {
    value: to,
    duration,
    delay,
    ease,
    onUpdate: () => onUpdate(proxy.value),
    onComplete,
  });
}

export { gsap };
