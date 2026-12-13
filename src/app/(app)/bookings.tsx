import React, { useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View, ActivityIndicator, Alert, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { parseISO } from 'date-fns';

export default function BookingsScreen() {
  const { activeTenant, memberships } = useAuth();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const tenantId = activeTenant?.id;

  // Determine if user can manage (approve/reject) bookings
  const membership = memberships.find((m) => m.tenant_id === tenantId);
  const canManage = Boolean(membership && (membership.role === 'admin' || membership.role === 'lead'));
  const isMember = Boolean(membership?.role === 'member');

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['bookings', tenantId, statusFilter, canManage ? 'manage' : 'own'],
    queryFn: async () => {
      if (!tenantId) return [];
      const url = statusFilter === 'all'
        ? `/bookings?tenant_id=${tenantId}`
        : `/bookings?tenant_id=${tenantId}&status=${statusFilter}`;
      const { bookings: b } = await api.get(url);
      return b as any[];
    },
    enabled: !!tenantId,
  });

  const filtered = statusFilter === 'all' ? bookings : bookings.filter((b: any) => b.status === statusFilter);

  const handleCancel = async (id: string) => {
    await Alert.alert('Cancel booking', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Yes',
        onPress: async () => {
          try {
            await api.delete(`/bookings/${id}`);
            setRefreshing(true);
          } catch (err: any) {
            Alert.alert('Error', err.message || 'Cancel failed');
          }
        },
      },
    ]);
  };

  const handleApproveReject = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await api.patch(`/bookings/${id}`, { status });
      setRefreshing(true);
    } catch (err: any) {
      Alert.alert('Error', err.message || `Failed to ${status} booking`);
    }
  };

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
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => setRefreshing(false)} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title}>My Bookings</Text>
          <Text style={styles.sub}>{activeTenant?.name}</Text>
        </View>

        {canManage && (
          <View style={styles.manageBadge}>
            <Badge variant="campus">
              <Text style={styles.manageText}>{membership?.role.toUpperCase()} — can approve/reject</Text>
            </Badge>
          </View>
        )}

        <View style={styles.filterRow}>
          {['all', 'pending', 'approved', 'rejected', 'cancelled'].map((status) => (
            <TouchableOpacity
              key={status}
              onPress={() => setStatusFilter(status)}
              style={[
                styles.filterChip,
                statusFilter === status && styles.filterChipActive,
              ]}
            >
              <Text style={[styles.filterChipText, statusFilter === status && styles.filterChipTextActive]}>
                {status}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              {statusFilter === 'all'
                ? isMember
                  ? "You haven't booked any resources yet."
                  : 'No bookings for this campus yet.'
                : `No ${statusFilter} bookings.`}
            </Text>
            <Text style={styles.emptySub}>
              {statusFilter === 'all'
                ? 'Browse resources and make your first booking.'
                : `Try a different status filter.`}
            </Text>
            {!isMember && statusFilter === 'pending' && (
              <TouchableOpacity style={styles.emptyAction} onPress={() => setStatusFilter('all')}>
                <Text style={styles.emptyActionText}>View all bookings</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.listContent}>
            {filtered.map((item) => (
              <BookingRow
                key={item.id}
                booking={item}
                onCancel={handleCancel}
                onApproveReject={handleApproveReject}
                canManage={canManage}
                isMember={isMember}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function BookingRow({
  booking,
  onCancel,
  onApproveReject,
  canManage,
  isMember,
}: {
  booking: any;
  onCancel: (id: string) => void;
  onApproveReject: (id: string, status: 'approved' | 'rejected') => void;
  canManage: boolean;
  isMember: boolean;
}) {
  const statusColors: Record<string, { bg: string; text: string; border: string }> = {
    pending: { bg: '#fef3c7', text: '#92400e', border: '#fcd34d' },
    approved: { bg: '#d1fae5', text: '#065f46', border: '#67e8f9' },
    rejected: { bg: '#fee2e2', text: '#991b1b', border: '#fca5a5' },
    cancelled: { bg: '#f1f5f9', text: '#475569', border: '#cbd5e1' },
  };
  const style = statusColors[booking.status] || statusColors.pending;

  let timeText = '';
  try {
    const start = parseISO(booking.start_time);
    const end = parseISO(booking.end_time);
    timeText = `${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} ${start.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })} – ${end.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`;
  } catch {
    timeText = booking.start_time;
  }

  const canCancel = booking.status === 'pending' || booking.status === 'approved';
  const showActions = canManage && booking.status === 'pending';

  return (
    <Card padded style={styles.card}>
      <View style={styles.row}>
        <View style={styles.info}>
          <Text style={styles.resourceName}>{booking.resource_name}</Text>
          <Text style={styles.timeText}>{timeText}</Text>
          <Text style={styles.bookedBy}>
            Booked by {booking.user_name} &bull; {new Date(booking.created_at).toLocaleDateString()}
          </Text>
        </View>
        <Badge
          variant="default"
          style={[styles.statusBadge, { backgroundColor: style.bg, borderColor: style.border }]}
        >
          <Text style={[styles.statusText, { color: style.text }]}>{booking.status}</Text>
        </Badge>
      </View>

      {showActions ? (
        <View style={styles.actionsRow}>
          <TouchableOpacity
            onPress={() => onApproveReject(booking.id, 'approved')}
            style={styles.approveBtn}
          >
            <Text style={styles.approveText}>Approve</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => onApproveReject(booking.id, 'rejected')}
            style={styles.rejectBtn}
          >
            <Text style={styles.rejectText}>Reject</Text>
          </TouchableOpacity>
        </View>
      ) : canCancel && !canManage && (
        <TouchableOpacity
          onPress={() => onCancel(booking.id)}
          style={styles.cancelBtn}
        >
          <Text style={styles.cancelText}>Cancel booking</Text>
        </TouchableOpacity>
      )}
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
  manageBadge: {
    marginHorizontal: 20,
    marginBottom: 10,
  },
  manageText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  filterRow: {
    paddingHorizontal: 20,
    marginBottom: 14,
    gap: 8,
  },
  filterChip: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    backgroundColor: '#f1f5f9',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterChipActive: {
    backgroundColor: '#0284c7',
    borderColor: '#0284c7',
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginHorizontal: 20,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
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
  resourceName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  timeText: {
    fontSize: 14,
    color: '#334155',
    marginTop: 4,
  },
  bookedBy: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  approveBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 14,
    backgroundColor: '#d1fae5',
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#67e8f9',
  },
  approveText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#065f46',
  },
  rejectBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 14,
    backgroundColor: '#fee2e2',
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fca5a5',
  },
  rejectText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#991b1b',
  },
  cancelBtn: {
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: '#fee2e2',
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#dc2626',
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
  emptyAction: {
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#e0f2fe',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#0ea5e9',
  },
  emptyActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0284c7',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
};
