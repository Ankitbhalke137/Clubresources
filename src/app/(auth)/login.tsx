/**
 * @fileoverview Sign-in screen with GSAP hero animations, form validation, and demo quick-fill.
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
  LogIn,
  Mail,
  Sparkles,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { GsapFloatingOrb, GsapPressable, GsapReveal } from '@/components/ui/animated';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { MaxContentWidth, Radius, elevation, type AppColors } from '@/constants/theme';

/**
 * Pre-seeded demo credentials surfaced below the login card for quick role testing.
 */
const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@campus.edu', password: 'admin123' },
  { role: 'Lead', email: 'lead@robotics.edu', password: 'lead123' },
  { role: 'Member', email: 'member@campus.edu', password: 'member123' },
] as const;

/**
 * Authentication entry screen allowing users to sign in with email/password or autofill demo roles.
 *
 * @returns The rendered login screen.
 */
export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const insets = useSafeAreaInsets();
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  /**
   * Validates credentials and exchanges them for a session token via `/auth/login`.
   */
  const handleLogin = async (e?: unknown) => {
    (e as { preventDefault?: () => void } | undefined)?.preventDefault?.();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter your email and password to continue.');
      return;
    }
    setLoading(true);
    try {
      const { token, user } = await api.post('/auth/login', { email: email.trim(), password });
      await login(token, user);
      router.replace('/');
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Populates the email and password fields from a selected demo preset.
   *
   * @param account - One of the predefined {@link DEMO_ACCOUNTS} entries.
   */
  const fillDemoAccount = (account: (typeof DEMO_ACCOUNTS)[number]) => {
    setEmail(account.email);
    setPassword(account.password);
    setError('');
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
            <GsapFloatingOrb distanceY={-9} distanceX={10} duration={4.4} delay={0.6} style={styles.heroBubbleLeft} />
            <GsapReveal y={14} scale={0.92} duration={0.48} style={styles.heroCenter}>
              <View style={styles.logo}>
                <GraduationCap size={30} color={c.onGradient} strokeWidth={2} />
              </View>
              <Text style={styles.brand}>Campus</Text>
              <Text style={styles.tagline}>Resource &amp; booking portal</Text>
            </GsapReveal>
          </LinearGradient>

          <View style={styles.formWrap}>
            <GsapReveal index={1} y={22}>
              <Card elevated style={styles.card}>
                <Text style={styles.cardTitle}>Welcome back</Text>
                <Text style={styles.cardSub}>Sign in to book rooms, kits and spaces.</Text>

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
                  placeholder="••••••••"
                  icon={Lock}
                  secureTextEntry
                  autoComplete="password"
                  value={password}
                  onChangeText={setPassword}
                  onSubmitEditing={handleLogin}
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
                  label="Sign in"
                  icon={LogIn}
                  size="lg"
                  onPress={handleLogin}
                  loading={loading}
                  disabled={loading}
                  fullWidth
                />

                <Pressable
                  onPress={() => router.push('/signup')}
                  style={styles.switchRow}
                  accessibilityRole="button"
                >
                  <Text style={styles.switchText}>New here?</Text>
                  <Text style={styles.switchLink}>Create an account</Text>
                  <ArrowRight size={14} color={c.brand} strokeWidth={2.6} />
                </Pressable>
              </Card>
            </GsapReveal>

            <GsapReveal index={2} y={16} style={styles.demoBlock}>
              <View style={styles.demoHeader}>
                <Sparkles size={13} color={c.textMuted} strokeWidth={2.2} />
                <Text style={styles.demoTitle}>Demo accounts — tap to autofill</Text>
              </View>
              {DEMO_ACCOUNTS.map((account) => (
                <GsapPressable
                  key={account.email}
                  onPress={() => fillDemoAccount(account)}
                  pressedScale={0.98}
                  hoverScale={1.01}
                  style={styles.demoRow}
                >
                  <View style={styles.demoRolePill}>
                    <Text style={styles.demoRole}>{account.role}</Text>
                  </View>
                  <Text style={styles.demoCreds} numberOfLines={1}>
                    {account.email} · {account.password}
                  </Text>
                  <ArrowRight size={14} color={c.textMuted} strokeWidth={2.4} />
                </GsapPressable>
              ))}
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
    demoBlock: {
      marginTop: 22,
      gap: 8,
    },
    demoHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      marginBottom: 2,
    },
    demoTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: c.textMuted,
    },
    demoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: Radius.md,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      ...elevation(c, 'sm'),
    },
    demoRowPressed: {
      backgroundColor: c.surfaceAlt,
    },
    demoRolePill: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: Radius.pill,
      backgroundColor: c.brandSoft,
    },
    demoRole: {
      fontSize: 10,
      fontWeight: '800',
      color: c.brandText,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    demoCreds: {
      flex: 1,
      fontSize: 12,
      fontWeight: '500',
      color: c.textSecondary,
    },
  });
