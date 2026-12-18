/**
 * @fileoverview Account registration screen with client-side validation and GSAP entrance motion.
 */

import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertCircle,
  ArrowRight,
  GraduationCap,
  Lock,
  Mail,
  UserPlus,
  UserRound,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { GsapFloatingOrb, GsapReveal } from '@/components/ui/animated';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { MaxContentWidth, Radius, elevation, type AppColors } from '@/constants/theme';

/**
 * Registration screen enabling new campus members to create an account and sign in immediately.
 *
 * @returns The rendered signup screen.
 */
export default function SignupScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const insets = useSafeAreaInsets();
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  /**
   * Validates name, email syntax, and password length before posting to `/auth/register`.
   */
  const handleSignup = async (e?: unknown) => {
    (e as { preventDefault?: () => void } | undefined)?.preventDefault?.();
    setError('');

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedName) {
      setError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      const { token, user } = await api.post('/auth/register', {
        name: trimmedName,
        email: trimmedEmail,
        password,
      });
      await login(token, user);
      router.replace('/');
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <LinearGradient
            colors={c.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.hero, { paddingTop: insets.top + 34 }]}
          >
            <GsapFloatingOrb distanceY={12} distanceX={-8} duration={3.8} style={styles.heroBubble} />
            <GsapFloatingOrb distanceY={-9} distanceX={10} duration={4.5} delay={0.5} style={styles.heroBubbleLeft} />
            <GsapReveal y={14} scale={0.92} duration={0.48} style={styles.heroCenter}>
              <View style={styles.logo}>
                <GraduationCap size={30} color={c.onGradient} strokeWidth={2} />
              </View>
              <Text style={styles.brand}>Join Campus</Text>
              <Text style={styles.tagline}>Book rooms, kits and event spaces</Text>
            </GsapReveal>
          </LinearGradient>

          <View style={styles.formWrap}>
            <GsapReveal index={1} y={22}>
              <Card elevated style={styles.card}>
                <Text style={styles.cardTitle}>Create your account</Text>
                <Text style={styles.cardSub}>It only takes a minute.</Text>

                <Input
                  label="Full name"
                  placeholder="Alex Rivera"
                  autoCapitalize="words"
                  autoComplete="name"
                  icon={UserRound}
                  value={name}
                  onChangeText={setName}
                />
                <Input
                  label="Email"
                  placeholder="name@campus.edu"
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  icon={Mail}
                  value={email}
                  onChangeText={setEmail}
                />
                <Input
                  label="Password"
                  placeholder="At least 8 characters"
                  icon={Lock}
                  secureTextEntry
                  autoComplete="new-password"
                  hint="Use 8 or more characters for a stronger password."
                  value={password}
                  onChangeText={setPassword}
                  onSubmitEditing={handleSignup}
                  returnKeyType="go"
                  containerStyle={{ marginBottom: 18 }}
                />

                {error ? (
                  <GsapReveal y={6} scale={0.98} duration={0.24}>
                    <View style={styles.errorRow}>
                      <AlertCircle size={16} color={c.danger} strokeWidth={2.2} />
                      <Text style={styles.errorText}>{error}</Text>
                    </View>
                  </GsapReveal>
                ) : null}

                <Button
                  label="Create account"
                  icon={UserPlus}
                  size="lg"
                  onPress={handleSignup}
                  loading={loading}
                  disabled={loading}
                  fullWidth
                />

                <Pressable
                  onPress={() => router.push('/login')}
                  style={styles.switchRow}
                  accessibilityRole="button"
                >
                  <Text style={styles.switchText}>Already have an account?</Text>
                  <Text style={styles.switchLink}>Sign in</Text>
                  <ArrowRight size={14} color={c.brand} strokeWidth={2.6} />
                </Pressable>
              </Card>
            </GsapReveal>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const makeStyles = (c: AppColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.bg,
    },
    flex: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
      paddingBottom: 32,
    },
    hero: {
      paddingBottom: 62,
      paddingHorizontal: 24,
      alignItems: 'center',
      borderBottomLeftRadius: Radius.xl,
      borderBottomRightRadius: Radius.xl,
      overflow: 'hidden',
    },
    heroCenter: {
      alignItems: 'center',
    },
    heroBubble: {
      position: 'absolute',
      top: -60,
      right: -40,
      width: 190,
      height: 190,
      borderRadius: 95,
      backgroundColor: 'rgba(255,255,255,0.09)',
    },
    heroBubbleLeft: {
      position: 'absolute',
      bottom: -45,
      left: -35,
      width: 130,
      height: 130,
      borderRadius: 65,
      backgroundColor: 'rgba(255,255,255,0.06)',
    },
    logo: {
      width: 64,
      height: 64,
      borderRadius: 21,
      backgroundColor: c.heroGlass,
      borderWidth: 1,
      borderColor: c.heroGlassBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    brand: {
      fontSize: 30,
      fontWeight: '800',
      color: c.onGradient,
      letterSpacing: -0.6,
      marginTop: 12,
    },
    tagline: {
      fontSize: 14,
      color: c.gradientSubtext,
      marginTop: 4,
    },
    formWrap: {
      width: '100%',
      maxWidth: MaxContentWidth,
      alignSelf: 'center',
      paddingHorizontal: 20,
      marginTop: -38,
    },
    card: {
      borderRadius: Radius.xl,
      padding: 22,
      ...elevation(c, 'lg'),
    },
    cardTitle: {
      fontSize: 23,
      fontWeight: '800',
      color: c.text,
      textAlign: 'center',
      letterSpacing: -0.5,
    },
    cardSub: {
      fontSize: 14,
      color: c.textSecondary,
      textAlign: 'center',
      marginTop: 4,
      marginBottom: 20,
    },
    errorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      padding: 11,
      borderRadius: Radius.sm,
      backgroundColor: c.dangerSoft,
      borderWidth: 1,
      borderColor: c.dangerBorder,
      marginBottom: 14,
    },
    errorText: {
      flex: 1,
      color: c.dangerText,
      fontSize: 13,
      fontWeight: '600',
    },
    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      marginTop: 18,
    },
    switchText: {
      fontSize: 13,
      color: c.textSecondary,
    },
    switchLink: {
      fontSize: 13,
      fontWeight: '800',
      color: c.brand,
    },
  });
