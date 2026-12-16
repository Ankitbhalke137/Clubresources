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
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { api } from '@/lib/api';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { MaxContentWidth, Radius, elevation, type AppColors } from '@/constants/theme';

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@campus.edu', password: 'admin123' },
  { role: 'Lead', email: 'lead@robotics.edu', password: 'lead123' },
  { role: 'Member', email: 'member@campus.edu', password: 'member123' },
];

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

  const handleLogin = async (e?: any) => {
    e?.preventDefault();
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
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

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
            <View style={styles.heroBubble} />
            <View style={styles.logo}>
              <GraduationCap size={30} color={c.onGradient} strokeWidth={2} />
            </View>
            <Text style={styles.brand}>Campus</Text>
            <Text style={styles.tagline}>Resource &amp; booking portal</Text>
          </LinearGradient>

          <View style={styles.formWrap}>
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
                <View style={styles.errorRow}>
                  <AlertCircle size={16} color={c.danger} strokeWidth={2.2} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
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

            <View style={styles.demoBlock}>
              <View style={styles.demoHeader}>
                <Sparkles size={13} color={c.textMuted} strokeWidth={2.2} />
                <Text style={styles.demoTitle}>Demo accounts — tap to autofill</Text>
              </View>
              {DEMO_ACCOUNTS.map((account) => (
                <Pressable
                  key={account.email}
                  onPress={() => fillDemoAccount(account)}
                  style={({ pressed }) => [styles.demoRow, pressed && styles.demoRowPressed]}
                >
                  <Text style={styles.demoRole}>{account.role}</Text>
                  <Text style={styles.demoCreds} numberOfLines={1}>
                    {account.email} · {account.password}
                  </Text>
                  <ArrowRight size={14} color={c.textMuted} strokeWidth={2.4} />
                </Pressable>
              ))}
            </View>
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
      paddingBottom: 58,
      paddingHorizontal: 24,
      alignItems: 'center',
      borderBottomLeftRadius: Radius.xl,
      borderBottomRightRadius: Radius.xl,
      overflow: 'hidden',
    },
    heroBubble: {
      position: 'absolute',
      top: -60,
      right: -40,
      width: 180,
      height: 180,
      borderRadius: 90,
      backgroundColor: 'rgba(255,255,255,0.08)',
    },
    logo: {
      width: 62,
      height: 62,
      borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.18)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.3)',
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
      marginTop: -36,
    },
    card: {
      borderRadius: Radius.xl,
      padding: 20,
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
      gap: 6,
    },
    demoHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      marginBottom: 4,
    },
    demoTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: c.textMuted,
    },
    demoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 9,
      paddingHorizontal: 12,
      borderRadius: Radius.sm,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    demoRowPressed: {
      backgroundColor: c.surfaceAlt,
    },
    demoRole: {
      width: 58,
      fontSize: 11,
      fontWeight: '800',
      color: c.brandText,
      textTransform: 'uppercase',
      letterSpacing: 0.4,
    },
    demoCreds: {
      flex: 1,
      fontSize: 12,
      color: c.textSecondary,
    },
  });
