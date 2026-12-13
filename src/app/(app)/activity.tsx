import { ScrollView, Text, View, ActivityIndicator } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function ActivityScreen() {
  const { activeTenant } = useAuth();
  const tenantId = activeTenant?.id;

  const { data: activity = [], isLoading } = useQuery({
    queryKey: ['activity', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { activity: acts } = await api.get(`/activity?tenant_id=${tenantId}`);
      return acts as any[];
    },
    enabled: !!tenantId,
  });

  if (!tenantId) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>Select a campus first</Text>
        <Text style={styles.emptySub}>Go to Dashboard and choose a campus or club.</Text>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0284c7" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Activity log</Text>
          <Text style={styles.sub}>{activeTenant?.name}</Text>
        </View>

        {activity.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No recent activity</Text>
            <Text style={styles.emptySub}>Bookings and approvals will appear here.</Text>
          </View>
        ) : (
          <View style={styles.listContent}>
            {activity.map((item) => (
              <ActivityRow key={item.id} item={item} />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function ActivityRow({ item }: { item: any }) {
  const actionLabels: Record<string, string> = {
    booking_created: 'Booking requested',
    booking_approved: 'Booking approved',
    booking_rejected: 'Booking rejected',
    booking_cancelled: 'Booking cancelled',
  };

  const time = new Date(item.created_at).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <Card padded style={styles.card}>
      <View style={styles.row}>
        <View style={styles.info}>
          <Text style={styles.action}>{actionLabels[item.action] || item.action}</Text>
          <Text style={styles.meta}>{item.user_name} &bull; {time}</Text>
        </View>
        <Badge variant="info">
          <Text style={styles.targetText}>{item.target_type}</Text>
        </Badge>
      </View>
    </Card>
  );
}

const styles: { [key: string]: any } = {
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    paddingBottom: 24,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  sub: {
    fontSize: 15,
    color: '#64748b',
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginHorizontal: 20,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  info: {
    flex: 1,
  },
  action: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  meta: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  targetText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  empty: {
    marginTop: 60,
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  emptySub: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 6,
    textAlign: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
};
