import { ScrollView, Text, TouchableOpacity, View, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import type { Membership, Resource } from '@/types';

export default function DashboardScreen() {
  const { user, memberships, isLoading, activeTenant, setActiveTenant } = useAuth();
  const router = useRouter();
  const selectedTenantId = activeTenant?.id ?? null;

  const fetchResources = async () => {
    if (!selectedTenantId) return [];
    const { resources } = await api.get(`/resources?tenant_id=${selectedTenantId}`);
    return resources as Resource[];
  };

  const fetchBookings = async () => {
    if (!selectedTenantId) return [];
    const { bookings } = await api.get(`/bookings?tenant_id=${selectedTenantId}`);
    return bookings as any[];
  };

  const { data: resources = [], isLoading: loadingResources } = useQuery({
    queryKey: ['resources', selectedTenantId],
    queryFn: fetchResources,
    enabled: !!selectedTenantId,
  });

  const { data: bookings = [] } = useQuery({
    queryKey: ['bookings', selectedTenantId],
    queryFn: fetchBookings,
    enabled: !!selectedTenantId,
  });

  const pendingCount = bookings.filter((b: any) => b.status === 'pending').length;
  const approvedCount = bookings.filter((b: any) => b.status === 'approved').length;

  const handleTenantSelect = (membership: Membership) => {
    setActiveTenant(membership.tenant);
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0284c7" />
      </View>
    );
  }

  if (!user) {
    return null;
  }

  const tenant = memberships.find((m) => m.tenant_id === selectedTenantId)?.tenant;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <LinearGradient colors={['#0ea5e9', '#0284c7', '#0c4a6e']} style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.welcome}>Welcome back, {user.name}</Text>
            <View style={styles.roleBadgeWrap}>
              <Badge variant={user?.role === 'admin' ? 'danger' : user?.role === 'lead' ? 'success' : 'campus'}>
                <Text style={styles.roleText}>{user?.role}</Text>
              </Badge>
            </View>
            <Text style={styles.welcomeSub}>Campus Resource &amp; Booking Portal</Text>
          </View>
          <View style={styles.tenantPicker}>
            <TouchableOpacity
              onPress={() => {
                if (memberships.length) handleTenantSelect(memberships[0]);
              }}
              className="px-3 py-2 rounded-lg border border-white/20 bg-white/10"
            >
              <Text style={[styles.tenantLabel, !tenant && styles.tenantLabelActive]}>
                {tenant ? tenant.name : 'Select campus'}
              </Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* Tenant switcher list */}
        {memberships.length > 1 && (
          <View style={styles.switcher}>
            <Text style={styles.switcherTitle}>Switch campus / club</Text>
            <View style={styles.switcherList}>
              {memberships.map((m) => (
                <TouchableOpacity
                  key={m.id}
                  onPress={() => handleTenantSelect(m)}
                  style={[styles.switcherItem, selectedTenantId === m.tenant_id && styles.switcherItemActive]}
                >
                  <Text style={[styles.switcherItemText, selectedTenantId === m.tenant_id && styles.switcherItemTextActive]}>
                    {m.tenant.name}
                  </Text>
                  <Text style={[styles.switcherRole, selectedTenantId === m.tenant_id && styles.switcherRoleActive]}>
                    {m.role}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Stats */}
        {selectedTenantId && (
          <View style={styles.statsRow}>
            <StatCard label="Total bookings" value={bookings.length} variant="campus" />
            <StatCard label="Pending" value={pendingCount} variant="warning" />
            <StatCard label="Approved" value={approvedCount} variant="success" />
          </View>
        )}

        {/* Quick actions */}
        {selectedTenantId && (
          <Card padded style={styles.card}>
            <Text style={styles.sectionTitle}>Quick actions</Text>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={() => router.navigate('/resources' as any)}>
                <Text style={styles.actionLabel}>Browse resources</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={() => router.navigate('/bookings' as any)}>
                <Text style={styles.actionLabel}>My bookings</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={() => router.navigate('/activity' as any)}>
                <Text style={styles.actionLabel}>Activity log</Text>
              </TouchableOpacity>
            </View>
          </Card>
        )}

        {/* Resources */}
        {selectedTenantId && (
          <Card padded style={styles.card}>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Available resources</Text>
              <TouchableOpacity onPress={() => router.navigate('/resources' as any)} style={styles.sectionLinkWrap}>
                <Text style={styles.sectionLink}>View all &gt;</Text>
              </TouchableOpacity>
            </View>
            {loadingResources ? (
              <View style={styles.skeletonList}>
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} width="100%" height={70} />
                ))}
              </View>
            ) : resources.length === 0 ? (
              <Text style={styles.emptyText}>No resources available for this campus.</Text>
            ) : (
              <View style={styles.listContent}>
                {resources.map((item) => (
                  <ResourceRow key={item.id} resource={item as Resource} />
                ))}
              </View>
            )}
          </Card>
        )}

        {!selectedTenantId && memberships.length > 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>Select a campus or club to get started</Text>
            <Text style={styles.emptySub}>Choose from your memberships above.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function ResourceRow({ resource }: { resource: Resource }) {
  return (
    <View style={styles.resourceRow}>
      <View style={styles.resourceInfo}>
        <Text style={styles.resourceName}>{resource.name}</Text>
        <Text style={styles.resourceType}>{resource.type} &bull; capacity {resource.capacity ?? '—'}</Text>
      </View>
      <Badge variant={resource.type === 'room' ? 'campus' : 'info'}>{resource.type}</Badge>
    </View>
  );
}

function StatCard({ label, value, variant }: { label: string; value: number; variant: string }) {
  const bgColor = variant === 'campus' ? '#f0f9ff' : variant === 'warning' ? '#fffbeb' : '#f0fdf4';
  const textColor = variant === 'campus' ? '#0369a1' : variant === 'warning' ? '#b45309' : '#15803d';
  const dot = variant === 'campus' ? '#0284c7' : variant === 'warning' ? '#d97706' : '#15803d';

  return (
    <View style={[styles.statCard, { backgroundColor: bgColor }]}>
      <View style={[styles.statDot, { backgroundColor: dot }]} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={[styles.statLabel, { color: textColor }]}>{label}</Text>
    </View>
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
    paddingTop: 56,
    paddingBottom: 24,
    paddingHorizontal: 20,
  },
  headerContent: {
    flex: 1,
  },
  welcome: {
    fontSize: 26,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  welcomeSub: {
    fontSize: 15,
    color: '#bae6fd',
    marginTop: 4,
  },
  roleBadgeWrap: {
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  roleText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  tenantPicker: {
    marginTop: 14,
    alignSelf: 'flex-start',
  },
  tenantPickerActive: {
    marginTop: 14,
    alignSelf: 'flex-start',
  },
  tenantLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
  },
  tenantLabelActive: {
    color: '#ffffff',
  },
  switcher: {
    marginTop: 16,
    paddingHorizontal: 20,
  },
  switcherTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  switcherList: {
    flexDirection: 'row',
    gap: 10,
  },
  switcherItem: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  switcherItemActive: {
    backgroundColor: '#e0f2fe',
    borderColor: '#0ea5e9',
  },
  switcherItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
  },
  switcherItemTextActive: {
    color: '#0284c7',
  },
  switcherRole: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  switcherRoleActive: {
    color: '#0369a1',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    marginTop: 16,
  },
  statCard: {
    flex: 1,
    padding: 14,
    borderRadius: 14,
    minWidth: 100,
  },
  statDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  card: {
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  padded: {},
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 12,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionLink: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0284c7',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
  },
  skeletonList: {
    gap: 10,
  },
  resourceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  resourceInfo: {
    flex: 1,
  },
  resourceName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  resourceType: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  listContent: {
    paddingBottom: 8,
  },
  emptyState: {
    marginTop: 40,
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
  },
  emptySub: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 6,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 12,
  },
  sectionLinkWrap: {
    marginLeft: 8,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
};
