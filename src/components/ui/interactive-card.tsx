/**
 * @fileoverview Interactive animated React card component styled in Rosewood Red & Matte Black.
 *
 * Combines:
 * - Matte Black to Deep Rosewood gradient surface with subtle rosewood rim border and glow orb.
 * - On Web: interactive 3D pointer-tracking GSAP tilt (`rotateX` / `rotateY`) and hover lift.
 * - On iOS & Android: native UI-thread Reanimated spring scale and tactile press response.
 * - Optional collapsible detail drawer (`expandedContent`) with animated chevron rotation.
 */

import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { ChevronDown } from 'lucide-react-native';
import { GsapFloatingOrb, GsapReveal, GsapRotate } from '@/components/ui/animated';
import { GSAP_DURATION, GSAP_EASE, getWebElement, gsap, isWebReducedMotion } from '@/lib/gsap';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { Radius, elevation, type AppColors } from '@/constants/theme';

const IS_WEB = Platform.OS === 'web';
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Visual surface variant for {@link InteractiveCard}.
 */
export type InteractiveCardVariant = 'burgundy' | 'obsidian';

/**
 * Props for {@link InteractiveCard}.
 */
export interface InteractiveCardProps {
  /** Main card content (typically rendered with light/ivory text tokens `c.cardDarkText`). */
  children: React.ReactNode;
  /** Optional expandable detail content revealed when the user toggles expansion. */
  expandedContent?: React.ReactNode;
  /** Optional label displayed next to the expand chevron when `expandedContent` is provided. */
  expandLabel?: string;
  /** Gradient surface style (`'burgundy'` wine-and-black or `'obsidian'` matte charcoal). Defaults to `'burgundy'`. */
  variant?: InteractiveCardVariant;
  /** Optional tap action; when omitted and `expandedContent` is provided, tapping toggles expansion. */
  onPress?: () => void;
  /** Enables staggered entrance animation via {@link GsapReveal}. Defaults to `true`. */
  animated?: boolean;
  /** Stagger index used by {@link GsapReveal}. Defaults to `0`. */
  index?: number;
  /** Shows a subtle ambient floating rosewood sheen orb inside the card. Defaults to `true`. */
  showOrb?: boolean;
  /** Optional additional outer container styles. */
  style?: StyleProp<ViewStyle>;
  /** Accessibility label announced by screen readers. */
  accessibilityLabel?: string;
}

/**
 * React-based interactive animated card featuring a Rosewood Red & Matte Black aesthetic,
 * GSAP 3D pointer tilt on Web, and Reanimated spring physics on mobile.
 *
 * @param props - Card variant, press/expand handlers, stagger index, and children.
 * @returns An interactive, animated Rosewood & Black card surface.
 */
export function InteractiveCard({
  children,
  expandedContent,
  expandLabel = 'Details',
  variant = 'burgundy',
  onPress,
  animated = true,
  index = 0,
  showOrb = true,
  style,
  accessibilityLabel,
}: InteractiveCardProps) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const reducedMotion = useReducedMotion();
  const cardRef = useRef<ComponentRef<typeof View> | null>(null);
  const [expanded, setExpanded] = useState(false);

  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  // Attach interactive 3D pointer-tilt GSAP physics directly to the Web DOM element.
  useEffect(() => {
    if (!IS_WEB || isWebReducedMotion()) return;
    const el = getWebElement(cardRef.current);
    if (!el) return;

    const handleMouseMove = (event: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      gsap.to(el, {
        rotationY: nx * 6,
        rotationX: -ny * 6,
        scale: 1.014,
        transformPerspective: 900,
        duration: 0.24,
        ease: GSAP_EASE.press,
        overwrite: 'auto',
      });
    };

    const handleMouseLeave = () => {
      gsap.to(el, {
        rotationY: 0,
        rotationX: 0,
        scale: 1,
        duration: 0.42,
        ease: GSAP_EASE.spring,
        overwrite: 'auto',
      });
    };

    el.addEventListener('mousemove', handleMouseMove);
    el.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      el.removeEventListener('mousemove', handleMouseMove);
      el.removeEventListener('mouseleave', handleMouseLeave);
      gsap.killTweensOf(el);
    };
  }, []);

  const handlePressIn = () => {
    const shouldSkip = IS_WEB ? isWebReducedMotion() : reducedMotion;
    if (shouldSkip) return;

    if (IS_WEB) {
      const el = getWebElement(cardRef.current);
      if (el) {
        gsap.to(el, {
          scale: 0.978,
          opacity: 0.94,
          duration: GSAP_DURATION.press,
          ease: GSAP_EASE.press,
          overwrite: 'auto',
        });
      }
      return;
    }

    scale.value = withSpring(0.975, { damping: 18, stiffness: 320, mass: 0.75 });
    opacity.value = withTiming(0.94, { duration: 100, easing: Easing.out(Easing.quad) });
  };

  const handlePressOut = () => {
    const shouldSkip = IS_WEB ? isWebReducedMotion() : reducedMotion;
    if (shouldSkip) return;

    if (IS_WEB) {
      const el = getWebElement(cardRef.current);
      if (el) {
        gsap.to(el, {
          scale: 1,
          opacity: 1,
          duration: GSAP_DURATION.fast,
          ease: GSAP_EASE.spring,
          overwrite: 'auto',
        });
      }
      return;
    }

    scale.value = withSpring(1, { damping: 16, stiffness: 280, mass: 0.75 });
    opacity.value = withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) });
  };

  const nativeAnimatedStyle = useAnimatedStyle(() => {
    if (IS_WEB) return {};
    return {
      opacity: opacity.value,
      transform: [{ scale: scale.value }],
    };
  });

  const isInteractive = Boolean(onPress || expandedContent);
  const handleCardPress = () => {
    if (onPress) {
      onPress();
      return;
    }
    if (expandedContent) {
      setExpanded((prev) => !prev);
    }
  };

  const gradientColors =
    variant === 'burgundy' ? c.cardRosewoodGradient : c.cardObsidianGradient;

  const innerContent = (
    <>
      <LinearGradient
        pointerEvents="none"
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {/* Top Rosewood accent hairline */}
      <View pointerEvents="none" style={styles.accentEdge} />
      {showOrb && (
        <GsapFloatingOrb
          distanceY={8}
          distanceX={-6}
          duration={4.2}
          style={styles.sheenOrb}
        />
      )}

      <View style={styles.body}>
        {children}

        {expandedContent ? (
          <View style={styles.expandSection}>
            <Pressable
              onPress={() => setExpanded((prev) => !prev)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`${expanded ? 'Hide' : 'Show'} ${expandLabel}`}
              style={styles.expandToggle}
            >
              <Text style={styles.expandToggleText}>
                {expanded ? `Hide ${expandLabel.toLowerCase()}` : expandLabel}
              </Text>
              <GsapRotate active={expanded}>
                <ChevronDown size={15} color={c.cardDarkSubtext} strokeWidth={2.4} />
              </GsapRotate>
            </Pressable>

            {expanded && (
              <GsapReveal y={-6} scale={0.98} duration={0.24} style={styles.expandedDrawer}>
                {expandedContent}
              </GsapReveal>
            )}
          </View>
        ) : null}
      </View>
    </>
  );

  const cardElement = IS_WEB ? (
    isInteractive ? (
      <Pressable
        ref={cardRef}
        onPress={handleCardPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={[styles.card, style]}
      >
        {innerContent}
      </Pressable>
    ) : (
      <View ref={cardRef} style={[styles.card, style]}>
        {innerContent}
      </View>
    )
  ) : isInteractive ? (
    <AnimatedPressable
      onPress={handleCardPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[nativeAnimatedStyle, styles.card, style]}
    >
      {innerContent}
    </AnimatedPressable>
  ) : (
    <Animated.View style={[nativeAnimatedStyle, styles.card, style]}>
      {innerContent}
    </Animated.View>
  );

  if (animated) {
    return <GsapReveal index={index} y={16}>{cardElement}</GsapReveal>;
  }

  return cardElement;
}

const makeStyles = (c: AppColors) =>
  StyleSheet.create({
    card: {
      borderRadius: Radius.lg,
      borderWidth: 1,
      borderColor: c.cardDarkBorder,
      backgroundColor: c.surface,
      overflow: 'hidden',
      ...elevation(c, 'sm'),
    },
    accentEdge: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 2,
      backgroundColor: c.brand,
      opacity: 0.45,
    },
    sheenOrb: {
      position: 'absolute',
      top: -50,
      right: -40,
      width: 130,
      height: 130,
      borderRadius: 65,
      backgroundColor: 'rgba(136, 19, 55, 0.045)',
    },
    body: {
      padding: 16,
    },
    expandSection: {
      marginTop: 12,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: c.borderLight,
    },
    expandToggle: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 2,
    },
    expandToggleText: {
      fontSize: 11,
      fontWeight: '700',
      color: c.brandText,
      letterSpacing: 0.4,
      textTransform: 'uppercase',
    },
    expandedDrawer: {
      marginTop: 10,
      padding: 12,
      borderRadius: Radius.md,
      backgroundColor: c.bg,
      borderWidth: 1,
      borderColor: c.borderLight,
      gap: 6,
    },
  });

