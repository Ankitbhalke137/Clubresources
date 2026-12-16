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
  UserRound,
  UserPlus,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { api } from '@/lib/api';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { MaxContentWidth, Radius, elevation, type AppColors } from '@/constants/theme';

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

  const handleSignup = async (e?: any) => {
    e?.preventDefault();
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
    } catch (err: any) {
      setError(err.message || 'Signup failed');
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
            <View style={styles.heroBubble} />
            <View style={styles.logo}>
              <GraduationCap size={30} color={c.onGradient} strokeWidth={2} />
            </View>
            <Text style={styles.brand}>Join Campus</Text>
            <Text style={styles.tagline}>Book rooms, kits and event spaces</Text>
          </LinearGradient>

          <View style={styles.formWrap}>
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
                <View style={styles.errorRow}>
                  <AlertCircle size={16} color={c.danger} strokeWidth={2.2} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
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
  });
