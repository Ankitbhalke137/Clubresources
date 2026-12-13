import { useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import type { Resource } from '@/types';

export default function ResourcesScreen() {
  const { activeTenant } = useAuth();
  const [query, setQuery] = useState('');

  const tenantId = activeTenant?.id;

  const { data: resources = [], isLoading } = useQuery({
    queryKey: ['resources', tenantId, query],
    queryFn: async () => {
      if (!tenantId) return [];
      const { resources: res } = await api.get(`/resources?tenant_id=${tenantId}`);
      return res as Resource[];
    },
    enabled: !!tenantId,
  });

  const filtered = resources.filter((r) =>
    r.name.toLowerCase().includes(query.toLowerCase())
  );

  if (!tenantId) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>No campus selected</Text>
        <Text style={styles.emptySub}>Pick a campus or club from the Dashboard.</Text>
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
          <Text style={styles.title}>Resources</Text>
          <Text style={styles.sub}>{activeTenant?.name}</Text>
        </View>

        <Input
          label="Search resources"
          placeholder="e.g. room, kit, hall"
          value={query}
          onChangeText={setQuery}
          className="mb-5"
          style={styles.input}
        />

        {isLoading ? (
          <View style={styles.skeletonList}>
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} width="100%" height={100} />
            ))}
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No matching resources</Text>
            <Text style={styles.emptySub}>Try a different search term.</Text>
          </View>
        ) : (
          <View style={styles.listContent}>
            {filtered.map((item) => (
              <ResourceCard key={item.id} resource={item as Resource} />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function ResourceCard({ resource }: { resource: Resource }) {
  const router = useRouter();
  const typeColors: Record<string, string> = {
    room: '#0284c7',
    kit: '#059669',
    event_space: '#7c3aed',
  };

  return (
    <TouchableOpacity
      onPress={() => router.push(`/book/${resource.id}` as any)}
      style={styles.card}
    >
      <View style={styles.cardContent}>
        <View style={styles.badgeWrap}>
          <Badge variant="campus" style={[styles.typeBadge, { backgroundColor: typeColors[resource.type] || '#0284c7' }]}>
            {resource.type.replace('_', ' ')}
          </Badge>
        </View>
        <Text style={styles.name}>{resource.name}</Text>
        {resource.description && (
          <Text style={styles.desc}>{resource.description}</Text>
        )}
        <View style={styles.metaRow}>
          <Text style={styles.metaText}>Capacity: {resource.capacity ?? '—'}</Text>
          <Text style={styles.metaText}>Status: {'Active'}</Text>
        </View>
        <View style={styles.footerRow}>
          <Text style={styles.bookText}>Tap to book</Text>
          <Text style={styles.arrow}>&gt;</Text>
        </View>
      </View>
    </TouchableOpacity>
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
  input: {
    width: '100%',
    marginHorizontal: 20,
  },
  skeletonList: {
    gap: 12,
    paddingHorizontal: 20,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginHorizontal: 20,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardContent: {
    padding: 16,
  },
  badgeWrap: {
    alignSelf: 'flex-start',
  },
  typeBadge: {
    marginBottom: 10,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  desc: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 12,
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  metaText: {
    fontSize: 13,
    color: '#94a3b8',
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bookText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0284c7',
  },
  arrow: {
    fontSize: 18,
    color: '#cbd5e1',
    fontWeight: '700',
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
};
