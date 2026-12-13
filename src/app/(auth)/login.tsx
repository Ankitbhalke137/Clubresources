import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: any) => {
    e?.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { token, user } = await api.post('/auth/login', { email, password });
      await login(token, user);
      router.replace('/');
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0ea5e9', '#0284c7', '#0c4a6e']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Campus</Text>
          <Text style={styles.headerSub}>Resource &amp; Booking Portal</Text>
        </View>
      </LinearGradient>

      <KeyboardAvoidingView behavior="padding" style={styles.formContainer}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Card padded className="mb-6" style={styles.card}>
            <Text style={styles.cardTitle}>Welcome back</Text>
            <Text style={styles.cardSub}>Sign in to your campus account</Text>

            <Input
              label="Email"
              placeholder="name@campus.edu"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              className="mb-4"
            />
            <Input
              label="Password"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              className="mb-6"
            />

            {error && (
              <View style={styles.errorRow}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <Button
              onPress={handleLogin}
              loading={loading}
              className="mb-6"
              disabled={loading}
            >
              Sign in
            </Button>

            <TouchableOpacity onPress={() => router.push('/signup' as any)} style={styles.dividerRow}>
              <Text style={styles.dividerText}>Don&apos;t have an account?</Text>
              <Text style={styles.dividerLink}>Create account</Text>
            </TouchableOpacity>
          </Card>

          <View style={styles.quickDemo}>
            <Badge variant="campus">Demo credentials</Badge>
            <View style={styles.demoCreds}>
              <Text style={styles.demoLine}>admin@campus.edu / admin123</Text>
              <Text style={styles.demoLine}>lead@robotics.edu / lead123</Text>
              <Text style={styles.demoLine}>member@campus.edu / member123</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles: { [key: string]: any } = {
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingTop: 60,
    paddingBottom: 40,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  headerContent: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 34,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: 16,
    color: '#bae6fd',
    marginTop: 6,
    textAlign: 'center',
  },
  formContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  scrollContent: {
    paddingTop: 10,
    paddingBottom: 40,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 8,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
    textAlign: 'center',
  },
  cardSub: {
    fontSize: 15,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 20,
  },
  errorRow: {
    alignItems: 'center',
    marginBottom: 8,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  dividerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  dividerText: {
    fontSize: 14,
    color: '#64748b',
  },
  dividerLink: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0284c7',
  },
  quickDemo: {
    marginTop: 20,
    alignItems: 'center',
  },
  demoCreds: {
    marginTop: 8,
    gap: 4,
  },
  demoLine: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
  },
};
