import { useState } from 'react';
import { ScrollView, Text, View, Alert, ActivityIndicator, KeyboardAvoidingView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { Resource } from '@/types';

export default function BookResourceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, activeTenant } = useAuth();
  const router = useRouter();
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { data: resource, isLoading } = useQuery({
    queryKey: ['resource', id],
    queryFn: async () => {
      const { resource: r } = await api.get(`/resources/${id}`);
      return r as Resource;
    },
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0284c7" />
      </View>
    );
  }
  if (!resource || !user || !activeTenant) return null;

  const typeColors: Record<string, string> = {
    room: '#0284c7',
    kit: '#059669',
    event_space: '#7c3aed',
  };

  const handleBook = async (e: any) => {
    e?.preventDefault();
    setError('');
    if (!startTime || !endTime) {
      setError('Please select both start and end time.');
      return;
    }
    const start = new Date(startTime);
    const end = new Date(endTime);
    if (end <= start) {
      setError('End time must be after start time.');
      return;
    }
    setLoading(true);
    try {
      await api.post('/bookings', {
        resource_id: resource.id,
        start_time: start.toISOString(),
        end_time: end.toISOString(),
      });
      Alert.alert('Booked!', 'Your booking request has been submitted.', [
        { text: 'OK', onPress: () => router.navigate('/bookings' as any) },
      ]);
    } catch (err: any) {
      setError(err.message || 'Booking failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Card padded style={styles.card}>
          <View style={styles.headerRow}>
            <View style={styles.iconWrap}>
              <Text style={styles.icon}>{typeColors[resource.type] ? '●' : '●'}</Text>
            </View>
            <View>
              <Text style={styles.name}>{resource.name}</Text>
              <Text style={styles.type}>{resource.type.replace('_', ' ')} &bull; Campus: {activeTenant.name}</Text>
            </View>
          </View>
          {resource.description && (
            <View style={styles.descWrap}>
              <Text style={styles.descLabel}>About</Text>
              <Text style={styles.desc}>{resource.description}</Text>
            </View>
          )}
          <View style={styles.capacityRow}>
            <Text style={styles.capLabel}>Capacity</Text>
            <Text style={styles.capValue}>{resource.capacity ?? '—'}</Text>
          </View>
        </Card>

        <View style={styles.form}>
          <Input
            label="Start date & time"
            placeholder="2026-12-15 14:00"
            value={startTime}
            onChangeText={setStartTime}
            className="mb-4"
          />
          <Input
            label="End date & time"
            placeholder="2026-12-15 16:00"
            value={endTime}
            onChangeText={setEndTime}
            className="mb-6"
          />
          {error && (
            <View style={styles.errorRow}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}
          <Button
            onPress={handleBook}
            loading={loading}
            disabled={loading}
          >
            Request booking
          </Button>
        </View>

        <View style={styles.note}>
          <Text style={styles.noteText}>
            Members: request is pending until a lead or admin approves it.
            Leads &amp; admins: booking is auto-approved.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles: { [key: string]: any } = {
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  card: {
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 16,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#e0f2fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    color: '#0284c7',
    fontWeight: '700',
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  type: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  descWrap: {
    marginBottom: 12,
  },
  descLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  desc: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
  },
  capacityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  capLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
  },
  capValue: {
    fontSize: 14,
    color: '#0f172a',
    fontWeight: '700',
  },
  form: {
    paddingHorizontal: 20,
  },
  errorRow: {
    marginBottom: 8,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  note: {
    paddingHorizontal: 20,
    marginTop: 12,
  },
  noteText: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 19,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
};
